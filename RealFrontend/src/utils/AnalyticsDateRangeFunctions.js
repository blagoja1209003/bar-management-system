/*
============================================================
POMOSNI FUNKCII ZA ANALYTICS DATE RANGE
============================================================

Frontendot dozvoluva dva nacini za izbor na period:

1. preset, na primer:
   { datePreset: 'last-7-days' }

2. custom period, na primer:
   { fromDate: '2026-08-01', toDate: '2026-08-31' }

Vo request ne sakame da gi ispratime dvata nacini istovremeno.
`normalizeAnalyticsDateFilters` go cisti filter objektot pred API povik.

`resolveAnalyticsDateRange` go pretvora presetot vo konkretni fromDate i
toDate. Ova e korisno za simulacijata i kako jasen primer za backendot.
Vo produkcija backendot moze da ja zadrzi ovaa logika vo JavaScript ili da
ja premesti vo PostgreSQL, se dodeka gi koristi istite business-date pravila.
*/

const ANALYTICS_PRESET_DAY_COUNTS = {
  today: 1,
  'last-7-days': 7,
  'last-30-days': 30,
};

function parseDateOnly(value, fieldName) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`${fieldName} must use YYYY-MM-DD.`);
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error(`${fieldName} is not a valid calendar date.`);
  }

  return date;
}

function formatDateOnly(date) {
  return date.toISOString().slice(0, 10);
}

function shiftDateOnly(value, numberOfDays) {
  const date = parseDateOnly(value, 'date');
  date.setUTCDate(date.getUTCDate() + numberOfDays);
  return formatDateOnly(date);
}

function parseBusinessDayCutoff(value) {
  const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value ?? '');

  if (!match) {
    throw new Error('businessDayCutoff must use HH:mm or HH:mm:ss.');
  }

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = Number(match[3] ?? 0);

  if (hour > 23 || minute > 59 || second > 59) {
    throw new Error('businessDayCutoff is not a valid clock time.');
  }

  return hour * 60 + minute + second / 60;
}

function getZonedDateTimeParts(timestamp, timeZone) {
  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid timestamp used for analytics date range.');
  }

  let formatter;

  try {
    formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
  } catch {
    throw new Error(`Invalid IANA time zone: ${timeZone}`);
  }

  const parts = {};

  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      parts[part.type] = Number(part.value);
    }
  }

  return parts;
}

/*
Za UTC timestamp go vrakja business datumot na barot kako YYYY-MM-DD.
Ako lokalnoto vreme e pred cutoff, timestampot pripagja vo prethodniot
business den. Primer: 02:00 so cutoff 04:00 se broi vo prethodniot den.
*/
export function getBusinessDateForTimestamp(
  timestamp,
  {
    timeZone = 'Europe/Skopje',
    businessDayCutoff = '04:00',
  } = {},
) {
  const parts = getZonedDateTimeParts(timestamp, timeZone);
  const cutoffMinutes = parseBusinessDayCutoff(businessDayCutoff);
  const localMinutes =
    parts.hour * 60 + parts.minute + parts.second / 60;
  const localDate = [
    parts.year,
    String(parts.month).padStart(2, '0'),
    String(parts.day).padStart(2, '0'),
  ].join('-');

  return localMinutes < cutoffMinutes
    ? shiftDateOnly(localDate, -1)
    : localDate;
}

/*
Go cisti objektot sto ke stane query string.

- Ako ima custom fromDate/toDate, go trga datePreset.
- Ako ima preset, gi trga praznite custom datumi.
- Gi trga starite periodType i month polinja koi povekje ne se del od UI.

Drugite graph-specific filteri, kako productIds ili categoryId, ostanuvaat.
*/
export function normalizeAnalyticsDateFilters(
  filters = {},
  {
    defaultDatePreset = 'last-7-days',
    supportedDatePresets = Object.keys(ANALYTICS_PRESET_DAY_COUNTS),
  } = {},
) {
  const fromDate = filters.fromDate ?? '';
  const toDate = filters.toDate ?? '';
  const hasCustomDate = Boolean(fromDate || toDate);

  if (hasCustomDate) {
    const parsedFrom = parseDateOnly(fromDate, 'fromDate');
    const parsedTo = parseDateOnly(toDate, 'toDate');

    if (parsedTo < parsedFrom) {
      throw new Error('toDate cannot be before fromDate.');
    }

    const remainingFilters = { ...filters };
    delete remainingFilters.datePreset;
    delete remainingFilters.month;
    delete remainingFilters.periodType;

    return {
      ...remainingFilters,
      fromDate,
      toDate,
    };
  }

  const datePreset = filters.datePreset || defaultDatePreset;

  if (!supportedDatePresets.includes(datePreset)) {
    throw new Error(`Unsupported analytics date preset: ${datePreset}`);
  }

  const remainingFilters = { ...filters };
  delete remainingFilters.fromDate;
  delete remainingFilters.toDate;
  delete remainingFilters.month;
  delete remainingFilters.periodType;

  return {
    ...remainingFilters,
    datePreset,
  };
}

/*
Go pretvora presetot vo konkretni, inclusive business datumi.

Primer, ako tekovniot business datum e 2026-08-24:
last-7-days -> { fromDate: '2026-08-18', toDate: '2026-08-24' }

Ako vlezot vekje ima custom fromDate/toDate, samo gi proveruva i gi vrakja.
`includeCurrentBusinessDay: false` e za grafici sto ne treba da go koristat
tekovniot, seuste nezavrsen business den.
*/
export function resolveAnalyticsDateRange(
  filters = {},
  {
    now = Date.now(),
    timeZone = 'Europe/Skopje',
    businessDayCutoff = '04:00',
    includeCurrentBusinessDay = true,
    defaultDatePreset = 'last-7-days',
    supportedDatePresets = Object.keys(ANALYTICS_PRESET_DAY_COUNTS),
  } = {},
) {
  const normalizedFilters = normalizeAnalyticsDateFilters(filters, {
    defaultDatePreset,
    supportedDatePresets,
  });

  if (normalizedFilters.fromDate && normalizedFilters.toDate) {
    return {
      fromDate: normalizedFilters.fromDate,
      toDate: normalizedFilters.toDate,
    };
  }

  const dayCount = ANALYTICS_PRESET_DAY_COUNTS[normalizedFilters.datePreset];

  if (!dayCount) {
    throw new Error(
      `Cannot resolve analytics preset: ${normalizedFilters.datePreset}`,
    );
  }

  let toDate = getBusinessDateForTimestamp(now, {
    timeZone,
    businessDayCutoff,
  });

  if (!includeCurrentBusinessDay) {
    toDate = shiftDateOnly(toDate, -1);
  }

  return {
    fromDate: shiftDateOnly(toDate, -(dayCount - 1)),
    toDate,
  };
}
