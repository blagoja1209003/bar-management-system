'use strict';

const { computeBusinessDate } = require('./businessDay');
const {localDateTimeToUtc}=require('./analytics/dateRange');
/**
 * The "current business window" for live-view metrics: today's business
 * date (per computeBusinessDate) combined with the establishment's
 * opensAt/closesAt, handling establishments that close after midnight
 * (e.g. open 16:00, close 02:00 the next calendar day). Never returned to
 * the client — used only to scope which completed tickets count as
 * "today" for the live dashboard.
 */
function computeCurrentBusinessWindow(
  establishment,
  atUtc = new Date(),
) {
  const businessDate = computeBusinessDate(
    establishment,
    atUtc,
  );

  const opensAt = new Date(establishment.opensAt);
  const closesAt = new Date(establishment.closesAt);

  const openingTime = {
    hour: opensAt.getUTCHours(),
    minute: opensAt.getUTCMinutes(),
    second: opensAt.getUTCSeconds(),
  };

  const closingTime = {
    hour: closesAt.getUTCHours(),
    minute: closesAt.getUTCMinutes(),
    second: closesAt.getUTCSeconds(),
  };

  const businessDateParts = {
    year: businessDate.getUTCFullYear(),
    month: businessDate.getUTCMonth() + 1,
    day: businessDate.getUTCDate(),
  };

  const openingSeconds =
    openingTime.hour * 3600 +
    openingTime.minute * 60 +
    openingTime.second;

  const closingSeconds =
    closingTime.hour * 3600 +
    closingTime.minute * 60 +
    closingTime.second;

  const closingDate = new Date(
    Date.UTC(
      businessDateParts.year,
      businessDateParts.month - 1,
      businessDateParts.day,
    ),
  );

  if (closingSeconds <= openingSeconds) {
    closingDate.setUTCDate(
      closingDate.getUTCDate() + 1,
    );
  }

  const closingDateParts = {
    year: closingDate.getUTCFullYear(),
    month: closingDate.getUTCMonth() + 1,
    day: closingDate.getUTCDate(),
  };

  return {
    start: localDateTimeToUtc(
      {
        ...businessDateParts,
        ...openingTime,
      },
      establishment.ianaTimeZone,
    ),

    end: localDateTimeToUtc(
      {
        ...closingDateParts,
        ...closingTime,
      },
      establishment.ianaTimeZone,
    ),
  };
}

const PRESETS = ['current-businessday', 'yesterday', 'last-7-days', 'last-30-days', 'all-time'];

/**
 * Resolves a datePreset OR explicit fromDate/toDate into a concrete
 * [fromBusinessDate, toBusinessDate] pair (inclusive), for filtering
 * BarOrder.businessDate. Preset list is an assumption — not specified by
 * the frontend contract; adjust to match whatever the History drawer
 * actually offers.
 */
function resolveDateRange(establishment, { datePreset, fromDate, toDate }) {
  if (fromDate || toDate) {
    return {
      from: fromDate ? new Date(fromDate) : new Date(0),
      to: toDate ? new Date(toDate) : new Date(),
    };
  }

  const today = computeBusinessDate(establishment, new Date());
  const oneDayMs = 24 * 60 * 60 * 1000;

  switch (datePreset) {
    case 'yesterday': {
      const y = new Date(today.getTime() - oneDayMs);
      return { from: y, to: y };
    }
    case 'last-7-days':
      return { from: new Date(today.getTime() - 6 * oneDayMs), to: today };
    case 'last-30-days':
      return { from: new Date(today.getTime() - 29 * oneDayMs), to: today };
    case 'all-time':
      return { from: new Date(0), to: today };
    case 'current-businessday':
    default:
      return { from: today, to: today };
  }
}

module.exports = { computeCurrentBusinessWindow, resolveDateRange, PRESETS };