'use strict';

const { generateSalesTrendBuckets, getSalesTrendBucketStart, formatSalesTrendBucketLabel } = require('./productAnalyticsMath');

const SHIFT_WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DEFAULT_OPENS_AT = '16:00';
const DEFAULT_CLOSES_AT = '02:00';

function generateBusinessHourLabels(opensAt, closesAt) {
  const readHour = (value, fieldName) => {
    const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value ?? '');
    if (!match) throw new Error(`${fieldName} must use HH:mm or HH:mm:ss.`);
    const hour = Number(match[1]);
    const minute = Number(match[2]);
    const second = Number(match[3] ?? 0);
    if (hour > 23 || minute > 59 || second > 59) throw new Error(`${fieldName} is not a valid clock time.`);
    if (minute !== 0 || second !== 0) throw new Error(`${fieldName} must currently start on a whole hour.`);
    return hour;
  };

  const openingHour = readHour(opensAt, 'opensAt');
  const closingHour = readHour(closesAt, 'closesAt');
  const hours = [];
  let currentHour = openingHour;
  do {
    hours.push(`${String(currentHour).padStart(2, '0')}:00`);
    currentHour = (currentHour + 1) % 24;
  } while (currentHour !== closingHour && hours.length < 24);
  return hours;
}

function businessHoursFromOptions(options) {
  return generateBusinessHourLabels(options.opensAt ?? DEFAULT_OPENS_AT, options.closesAt ?? DEFAULT_CLOSES_AT);
}

function roundNumber(value, places = 1) {
  const multiplier = 10 ** places;
  return Math.round((Number(value) + Number.EPSILON) * multiplier) / multiplier;
}

function positiveQuantity(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

function businessDayBuckets(options) {
  return generateSalesTrendBuckets(options.fromDate, options.toDate, 'day');
}

function businessCoordinates(timestamp, options) {
  const dayStart = getSalesTrendBucketStart(timestamp, 'day', options);
  const hourStart = getSalesTrendBucketStart(timestamp, 'hour', options);
  const weekdayIndex = (new Date(dayStart).getUTCDay() + 6) % 7;
  return { dayStart, weekday: SHIFT_WEEKDAYS[weekdayIndex], hourLabel: formatSalesTrendBucketLabel(hourStart, 'hour', options.businessDayCutoff) };
}

function filterByBusinessPeriod(rows, options, timestampField) {
  const allowedDays = new Set(businessDayBuckets(options));
  return rows.filter((row) => row[timestampField] && allowedDays.has(businessCoordinates(row[timestampField], options).dayStart));
}

function weekdayCounts(options) {
  const counts = new Map(SHIFT_WEEKDAYS.map((weekday) => [weekday, 0]));
  for (const dayStart of businessDayBuckets(options)) {
    const index = (new Date(dayStart).getUTCDay() + 6) % 7;
    counts.set(SHIFT_WEEKDAYS[index], counts.get(SHIFT_WEEKDAYS[index]) + 1);
  }
  return counts;
}

function categoryMatches(row, categoryId) {
  return !categoryId || row.categoryId === categoryId;
}

function buildShiftWorkloadHeatmapRows(rawIncomingRows, options) {
  const { categoryId = '' } = options;
  const businessHours = businessHoursFromOptions(options);
  const counts = weekdayCounts(options);
  const totals = new Map();
  const rows = filterByBusinessPeriod(rawIncomingRows, options, 'stationAvailableAt').filter((row) => categoryMatches(row, categoryId));

  for (const row of rows) {
    const units = positiveQuantity(row.quantity ?? row.incomingUnits);
    if (units === 0) continue;
    const point = businessCoordinates(row.stationAvailableAt, options);
    if (!businessHours.includes(point.hourLabel)) continue;
    const key = `${point.hourLabel}|${point.weekday}`;
    totals.set(key, (totals.get(key) ?? 0) + units);
  }

  return businessHours.map((hourLabel) => ({
    hourLabel,
    weekdays: SHIFT_WEEKDAYS.map((weekday) => {
      const dayCount = counts.get(weekday);
      return { weekday, averageIncomingUnits: dayCount === 0 ? null : roundNumber((totals.get(`${hourLabel}|${weekday}`) ?? 0) / dayCount) };
    }),
  }));
}

function buildShiftStaffingWorkloadBuckets(rawStaffingCoverageRows, rawIncomingRows, options) {
  const businessHours = businessHoursFromOptions(options);
  const dayCount = businessDayBuckets(options).length;
  const staffingTotals = new Map();
  const incomingTotals = new Map();

  for (const row of filterByBusinessPeriod(rawStaffingCoverageRows, options, 'observedAt')) {
    const minutes = positiveQuantity(row.activeMinutes);
    const { hourLabel } = businessCoordinates(row.observedAt, options);
    if (minutes === 0 || !businessHours.includes(hourLabel)) continue;
    staffingTotals.set(hourLabel, (staffingTotals.get(hourLabel) ?? 0) + minutes / 60);
  }

  for (const row of filterByBusinessPeriod(rawIncomingRows, options, 'stationAvailableAt')) {
    const units = positiveQuantity(row.quantity ?? row.incomingUnits);
    const { hourLabel } = businessCoordinates(row.stationAvailableAt, options);
    if (units === 0 || !businessHours.includes(hourLabel)) continue;
    incomingTotals.set(hourLabel, (incomingTotals.get(hourLabel) ?? 0) + units);
  }

  return businessHours.map((hourLabel) => ({
    hourLabel,
    averageOnShiftEmployees: roundNumber((staffingTotals.get(hourLabel) ?? 0) / dayCount),
    averageIncomingUnits: roundNumber((incomingTotals.get(hourLabel) ?? 0) / dayCount),
  }));
}

function buildShiftPileUpPoints(rawQueueObservations, options) {
  const { categoryId = '' } = options;
  const businessHours = businessHoursFromOptions(options);
  const totals = new Map();
  const rows = filterByBusinessPeriod(rawQueueObservations, options, 'observedAt').filter((row) => categoryMatches(row, categoryId));

  for (const row of rows) {
    const minutes = positiveQuantity(row.observedMinutes);
    const waitingUnits = Math.max(0, Number(row.waitingItemUnits) || 0);
    const { hourLabel } = businessCoordinates(row.observedAt, options);
    if (minutes === 0 || !businessHours.includes(hourLabel)) continue;
    const current = totals.get(hourLabel) ?? { weightedUnits: 0, minutes: 0 };
    current.weightedUnits += waitingUnits * minutes;
    current.minutes += minutes;
    totals.set(hourLabel, current);
  }

  return businessHours.map((hourLabel) => {
    const total = totals.get(hourLabel);
    return { hourLabel, averageWaitingUnits: total ? roundNumber(total.weightedUnits / total.minutes) : 0 };
  });
}

function buildShiftDayOfWeekItems(rawCompletedRows, options) {
  const { weekday, categoryId = '' } = options;
  const businessHours = businessHoursFromOptions(options);
  if (!SHIFT_WEEKDAYS.includes(weekday)) throw new Error('Invalid business weekday.');
  const occurrenceCount = weekdayCounts(options).get(weekday);
  if (occurrenceCount === 0) return [];

  const totals = new Map();
  const rows = filterByBusinessPeriod(rawCompletedRows, options, 'completedAt').filter((row) => categoryMatches(row, categoryId));
  for (const row of rows) {
    const units = positiveQuantity(row.quantity ?? row.completedUnits);
    const point = businessCoordinates(row.completedAt, options);
    if (units === 0 || point.weekday !== weekday || !businessHours.includes(point.hourLabel)) continue;
    totals.set(point.hourLabel, (totals.get(point.hourLabel) ?? 0) + units);
  }
  return businessHours.map((hourLabel) => ({ hourLabel, averageCompletedUnits: roundNumber((totals.get(hourLabel) ?? 0) / occurrenceCount) }));
}

module.exports = {
  SHIFT_WEEKDAYS,
  generateBusinessHourLabels,
  buildShiftWorkloadHeatmapRows,
  buildShiftStaffingWorkloadBuckets,
  buildShiftPileUpPoints,
  buildShiftDayOfWeekItems,
};