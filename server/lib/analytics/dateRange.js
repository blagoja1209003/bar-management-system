'use strict';

const { computeBusinessDate } = require('../businessDay');

function toDateOnlyString(date) {
  return date.toISOString().slice(0, 10);
}

/**
 * "today" / "last-7-days" / "last-30-days" resolved into inclusive
 * fromDate/toDate business-date strings, using the establishment's own
 * time zone and cutoff — mirrors what the frontend's
 * AnalyticsDateRangeFunctions.js does client-side for display, but this
 * is the authoritative version the backend actually filters with.
 */
function resolveAnalyticsDateRange(establishment, { datePreset, fromDate, toDate }) {
  if (fromDate && toDate) {
    return { fromDate, toDate };
  }

  const today = computeBusinessDate(establishment, new Date());
  const todayStr = toDateOnlyString(today);
  const oneDayMs = 24 * 60 * 60 * 1000;

  switch (datePreset) {
    case 'last-7-days':
      return { fromDate: toDateOnlyString(new Date(today.getTime() - 6 * oneDayMs)), toDate: todayStr };
    case 'last-30-days':
      return { fromDate: toDateOnlyString(new Date(today.getTime() - 29 * oneDayMs)), toDate: todayStr };
    case 'today':
    default:
      return { fromDate: todayStr, toDate: todayStr };
  }
}
function formatBusinessDayCutoff(businessDayCutoff) {
  const d = new Date(businessDayCutoff);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

function parseDateOnlyParts(
  value,
  fieldName,
) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    throw new Error(
      `${fieldName} must use YYYY-MM-DD.`,
    );
  }

  const [year, month, day] =
    value.split('-').map(Number);

  const validationDate = new Date(
    Date.UTC(year, month - 1, day),
  );

  if (
    validationDate.getUTCFullYear() !== year ||
    validationDate.getUTCMonth() !== month - 1 ||
    validationDate.getUTCDate() !== day
  ) {
    throw new Error(
      `${fieldName} is not a valid calendar date.`,
    );
  }

  return {
    year,
    month,
    day,
  };
}

function shiftCalendarDate(
  dateParts,
  numberOfDays,
) {
  const date = new Date(
    Date.UTC(
      dateParts.year,
      dateParts.month - 1,
      dateParts.day,
    ),
  );

  date.setUTCDate(
    date.getUTCDate() + numberOfDays,
  );

  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

function getZonedDateTimeParts(
  date,
  timeZone,
) {
  let formatter;

  try {
    formatter = new Intl.DateTimeFormat(
      'en-GB',
      {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      },
    );
  } catch {
    throw new Error(
      `Invalid IANA time zone: ${timeZone}`,
    );
  }

  const parts = {};

  for (
    const part of formatter.formatToParts(date)
  ) {
    if (part.type !== 'literal') {
      parts[part.type] = Number(part.value);
    }
  }

  return parts;
}

function localDateTimeToUtc(
  {
    year,
    month,
    day,
    hour,
    minute,
    second,
  },
  timeZone,
) {
  const desiredLocalTime = Date.UTC(
    year,
    month - 1,
    day,
    hour,
    minute,
    second,
  );

  let candidate = new Date(
    desiredLocalTime,
  );

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const localParts =
      getZonedDateTimeParts(
        candidate,
        timeZone,
      );

    const representedLocalTime = Date.UTC(
      localParts.year,
      localParts.month - 1,
      localParts.day,
      localParts.hour,
      localParts.minute,
      localParts.second,
    );

    const correction =
      desiredLocalTime -
      representedLocalTime;

    if (correction === 0) {
      return candidate;
    }

    candidate = new Date(
      candidate.getTime() + correction,
    );
  }

  throw new Error(
    'Could not convert the business boundary to UTC.',
  );
}

/**
 * The actual UTC [start, end) instant boundaries covering an entire
 * business-date range — used for clipping WorkSession/queue-reconstruction
 * queries to the requested period. Distinct from resolveAnalyticsDateRange,
 * which only produces YYYY-MM-DD business-date strings for the ported math
 * layer's own per-row bucketing.
 */
function computeBusinessRangeBounds(
  establishment,
  fromDate,
  toDate,
) {
  const timeZone =
    establishment.ianaTimeZone;

  const cutoff = new Date(
    establishment.businessDayCutoff,
  );

  if (Number.isNaN(cutoff.getTime())) {
    throw new Error(
      'Invalid establishment business-day cutoff.',
    );
  }

  const cutoffTime = {
    hour: cutoff.getUTCHours(),
    minute: cutoff.getUTCMinutes(),
    second: cutoff.getUTCSeconds(),
  };

  const startDateParts =
    parseDateOnlyParts(
      fromDate,
      'fromDate',
    );

  const inclusiveEndDateParts =
    parseDateOnlyParts(
      toDate,
      'toDate',
    );

  const nextDateParts =
    shiftCalendarDate(
      inclusiveEndDateParts,
      1,
    );

  const start = localDateTimeToUtc(
    {
      ...startDateParts,
      ...cutoffTime,
    },
    timeZone,
  );

  const end = localDateTimeToUtc(
    {
      ...nextDateParts,
      ...cutoffTime,
    },
    timeZone,
  );

  if (end <= start) {
    throw new Error(
      'toDate cannot be before fromDate.',
    );
  }

  return {
    start,
    end,
  };
}

function formatTimeOnly(value) {
  const d = new Date(value);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

module.exports = { resolveAnalyticsDateRange, toDateOnlyString, formatBusinessDayCutoff, computeBusinessRangeBounds, formatTimeOnly, getZonedDateTimeParts, localDateTimeToUtc, shiftCalendarDate };
