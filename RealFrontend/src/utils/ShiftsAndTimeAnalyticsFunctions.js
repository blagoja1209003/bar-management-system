/*
============================================================
FUNKCII ZA ANALITIKA NA SMENI I VREME
============================================================

Ovde imame cetiri razlicni tipovi na incoming redovi:

1. `rawIncomingRows`: koga item units pristignale vo station queue
{
  lineId: 'line-1',
  categoryId: 'category-coffee',
  quantity: 2,
  stationAvailableAt: '2026-08-10T18:10:00.000Z'
}

2. `rawCompletedRows`: koga item units bile zavrseni
{
  lineId: 'line-1',
  categoryId: 'category-coffee',
  quantity: 2,
  completedAt: '2026-08-10T18:20:00.000Z'
}

3. `rawStaffingCoverageRows`: del od work session sto pripagja vo eden cas
{
  employeeId: 'employee-peter',
  observedAt: '2026-08-10T18:00:00.000Z',
  activeMinutes: 60
}
Ako Peter bil na smena samo od 18:15 do 19:00, activeMinutes e 45.

4. `rawQueueObservations`: queue sostojba sto vazela odreden broj minuti
{
  categoryId: 'category-coffee',
  observedAt: '2026-08-10T18:00:00.000Z',
  observedMinutes: 30,
  waitingItemUnits: 4
}

Zaednickite `options` izgledaat vaka:
{
  fromDate: '2026-08-10',
  toDate: '2026-08-16',
  timeZone: 'Europe/Skopje',
  businessDayCutoff: '04:00',
  opensAt: '16:00',
  closesAt: '02:00'
}
Od opensAt i closesAt helper funkcijata sama gi pravi site business-hour
etiketi sto treba da se prikazat. Close vremeto e exclusive: za 16:00 do
02:00 gi dobivame 16:00, 17:00 ... 00:00, 01:00.

Za sega presmetkite se citlivi vo JavaScript. Tocnoto secenje na session
i queue intervali po cas, filtriranjeto po bar i pogolemite SUM/GROUP BY
presmetki podocna verojatno ke bide podobro da se izvrshuvaat vo PostgreSQL.
*/

import {
  formatSalesTrendBucketLabel,
  generateSalesTrendBuckets,
  getSalesTrendBucketStart,
} from './ProductAnalyticsFunctions.js';

export const SHIFT_WEEKDAYS = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday',
  'Friday', 'Saturday', 'Sunday',
];

export const DEFAULT_OPENS_AT = '16:00';
export const DEFAULT_CLOSES_AT = '02:00';

/*
Od opensAt i closesAt pravi podredena lista na celi casovi. closesAt
ne se dodava bidejki e kraj na business windowot. Ako opensAt i closesAt
se isti, barot se tretira kako otvoren 24 casa.
*/
export function generateBusinessHourLabels(opensAt, closesAt) {
  const readHour = (value, fieldName) => {
    const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value ?? '');

    if (!match) {
      throw new Error(`${fieldName} must use HH:mm or HH:mm:ss.`);
    }

    const hour = Number(match[1]);
    const minute = Number(match[2]);
    const second = Number(match[3] ?? 0);

    if (hour > 23 || minute > 59 || second > 59) {
      throw new Error(`${fieldName} is not a valid clock time.`);
    }

    if (minute !== 0 || second !== 0) {
      throw new Error(`${fieldName} must currently start on a whole hour.`);
    }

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

export const DEFAULT_BUSINESS_HOURS = generateBusinessHourLabels(
  DEFAULT_OPENS_AT,
  DEFAULT_CLOSES_AT,
);

function businessHoursFromOptions(options) {
  return generateBusinessHourLabels(
    options.opensAt ?? DEFAULT_OPENS_AT,
    options.closesAt ?? DEFAULT_CLOSES_AT,
  );
}

/* 1. ZAEDNICKI MALI POMOSNI FUNKCII */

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
  return {
    dayStart,
    weekday: SHIFT_WEEKDAYS[weekdayIndex],
    hourLabel: formatSalesTrendBucketLabel(
      hourStart,
      'hour',
      options.businessDayCutoff,
    ),
  };
}

function filterByBusinessPeriod(rows, options, timestampField) {
  const allowedDays = new Set(businessDayBuckets(options));
  return rows.filter((row) => {
    if (!row[timestampField]) return false;
    return allowedDays.has(businessCoordinates(row[timestampField], options).dayStart);
  });
}

function weekdayCounts(options) {
  const counts = new Map(SHIFT_WEEKDAYS.map((weekday) => [weekday, 0]));
  for (const dayStart of businessDayBuckets(options)) {
    const index = (new Date(dayStart).getUTCDay() + 6) % 7;
    const weekday = SHIFT_WEEKDAYS[index];
    counts.set(weekday, counts.get(weekday) + 1);
  }
  return counts;
}

function categoryMatches(row, categoryId) {
  return !categoryId || row.categoryId === categoryId;
}

/* 2. WEEKDAY/TIME WORKLOAD HEATMAP */

/*
GLAVNA FUNKCIJA ZA WEEKDAY/TIME WORKLOAD HEATMAP.

VLEZ:
- rawIncomingRows od primerot na vrvot
- options: zaednickite options plus categoryId. Prazno categoryId znaci
  site kategorii. opensAt/closesAt ja odreduvaat listata na casovi.

IZLEZ:
[{ hourLabel: '18:00', weekdays: [
   { weekday: 'Monday', averageIncomingUnits: 4.5 }
] }]
Redovite se casovi, kolonite se Monday-Sunday. Vrednosta e prosecnata
incoming kolicina za toj cas i weekday vo izbraniot period. Weekday sto
voopsto ne postoi vo periodot dobiva null.
*/
export function buildShiftWorkloadHeatmapRows(rawIncomingRows, options) {
  const { categoryId = '' } = options;
  const businessHours = businessHoursFromOptions(options);
  const counts = weekdayCounts(options);
  const totals = new Map();
  const rows = filterByBusinessPeriod(
    rawIncomingRows,
    options,
    'stationAvailableAt',
  ).filter((row) => categoryMatches(row, categoryId));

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
      return {
        weekday,
        averageIncomingUnits: dayCount === 0
          ? null
          : roundNumber((totals.get(`${hourLabel}|${weekday}`) ?? 0) / dayCount),
      };
    }),
  }));
}

/* 3. ON-SHIFT EMPLOYEES VS WORKLOAD */

/*
GLAVNA FUNKCIJA ZA ON-SHIFT EMPLOYEES VS WORKLOAD.

VLEZ:
- rawStaffingCoverageRows: employee/hour interval redovi
- rawIncomingRows: incoming product-line redovi
- options: zaednickite options

IZLEZ:
[{ hourLabel, averageOnShiftEmployees, averageIncomingUnits }]
Grafikonot koristi isti casovi za dve linii. 45 activeMinutes se 0.75 od
eden employee-hour. Rezultatite se delat so brojot na biznis denovi vo
periodot za da dobieme prosek po den.
*/
export function buildShiftStaffingWorkloadBuckets(
  rawStaffingCoverageRows,
  rawIncomingRows,
  options,
) {
  const businessHours = businessHoursFromOptions(options);
  const dayCount = businessDayBuckets(options).length;
  const staffingTotals = new Map();
  const incomingTotals = new Map();

  const staffingRows = filterByBusinessPeriod(
    rawStaffingCoverageRows,
    options,
    'observedAt',
  );
  for (const row of staffingRows) {
    const minutes = positiveQuantity(row.activeMinutes);
    const { hourLabel } = businessCoordinates(row.observedAt, options);
    if (minutes === 0 || !businessHours.includes(hourLabel)) continue;
    staffingTotals.set(hourLabel, (staffingTotals.get(hourLabel) ?? 0) + minutes / 60);
  }

  const incomingRows = filterByBusinessPeriod(rawIncomingRows, options, 'stationAvailableAt');
  for (const row of incomingRows) {
    const units = positiveQuantity(row.quantity ?? row.incomingUnits);
    const { hourLabel } = businessCoordinates(row.stationAvailableAt, options);
    if (units === 0 || !businessHours.includes(hourLabel)) continue;
    incomingTotals.set(hourLabel, (incomingTotals.get(hourLabel) ?? 0) + units);
  }

  return businessHours.map((hourLabel) => ({
    hourLabel,
    averageOnShiftEmployees: roundNumber(
      (staffingTotals.get(hourLabel) ?? 0) / dayCount,
    ),
    averageIncomingUnits: roundNumber(
      (incomingTotals.get(hourLabel) ?? 0) / dayCount,
    ),
  }));
}

/* 4. PILE-UP ANALYSIS */

/*
GLAVNA FUNKCIJA ZA PILE-UP ANALYSIS.

VLEZ:
- rawQueueObservations od primerot na vrvot
- options: zaednickite options plus optional categoryId

IZLEZ:
[{ hourLabel: '18:00', averageWaitingUnits: 3.4 }]
averageWaitingUnits e vremenski teziniran. Queue od 5 items sto trael
60 minuti ima pogolema tezina od queue od 5 items sto trael 5 minuti.
*/
export function buildShiftPileUpPoints(rawQueueObservations, options) {
  const { categoryId = '' } = options;
  const businessHours = businessHoursFromOptions(options);
  const totals = new Map();
  const rows = filterByBusinessPeriod(
    rawQueueObservations,
    options,
    'observedAt',
  ).filter((row) => categoryMatches(row, categoryId));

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
    return {
      hourLabel,
      averageWaitingUnits: total
        ? roundNumber(total.weightedUnits / total.minutes)
        : 0,
    };
  });
}

/* 5. DAY-OF-WEEK ANALYSIS */

/*
GLAVNA FUNKCIJA ZA DAY-OF-WEEK ANALYSIS.

VLEZ:
- rawCompletedRows od primerot na vrvot
- options: zaednickite options plus:
  { weekday: 'Monday', categoryId: 'category-coffee' | '' }

IZLEZ:
[{ hourLabel: '18:00', averageCompletedUnits: 7.5 }]
Brojkata e prosek po site Monday denovi vo periodot, ne vkupna suma za
celiot period. categoryId moze da bide prazno za site kategorii.
*/
export function buildShiftDayOfWeekItems(rawCompletedRows, options) {
  const {
    weekday,
    categoryId = '',
  } = options;
  const businessHours = businessHoursFromOptions(options);
  if (!SHIFT_WEEKDAYS.includes(weekday)) throw new Error('Invalid business weekday.');
  const occurrenceCount = weekdayCounts(options).get(weekday);
  if (occurrenceCount === 0) return [];

  const totals = new Map();
  const rows = filterByBusinessPeriod(rawCompletedRows, options, 'completedAt')
    .filter((row) => categoryMatches(row, categoryId));
  for (const row of rows) {
    const units = positiveQuantity(row.quantity ?? row.completedUnits);
    const point = businessCoordinates(row.completedAt, options);
    if (units === 0 || point.weekday !== weekday || !businessHours.includes(point.hourLabel)) continue;
    totals.set(point.hourLabel, (totals.get(point.hourLabel) ?? 0) + units);
  }
  return businessHours.map((hourLabel) => ({
    hourLabel,
    averageCompletedUnits: roundNumber(
      (totals.get(hourLabel) ?? 0) / occurrenceCount,
    ),
  }));
}

/* 6. MALI MOCK PRIMERI I RACNI PROVERKI */

export const mockShiftIncomingRows = [
  { lineId: 'l1', categoryId: 'category-coffee', quantity: 2, stationAvailableAt: '2026-08-10T16:10:00Z' },
  { lineId: 'l2', categoryId: 'category-coffee', quantity: 3, stationAvailableAt: '2026-08-11T16:20:00Z' },
  { lineId: 'l3', categoryId: 'category-cocktails', quantity: 4, stationAvailableAt: '2026-08-14T20:15:00Z' },
  { lineId: 'l4', categoryId: 'category-cocktails', quantity: 6, stationAvailableAt: '2026-08-15T21:15:00Z' },
];

export const mockShiftCompletedRows = [
  { lineId: 'l1', categoryId: 'category-coffee', quantity: 2, completedAt: '2026-08-10T16:20:00Z' },
  { lineId: 'l2', categoryId: 'category-coffee', quantity: 3, completedAt: '2026-08-11T16:35:00Z' },
  { lineId: 'l3', categoryId: 'category-cocktails', quantity: 4, completedAt: '2026-08-14T20:30:00Z' },
];

export const mockShiftStaffingRows = [
  { employeeId: 'employee-peter', observedAt: '2026-08-10T16:00:00Z', activeMinutes: 60 },
  { employeeId: 'employee-marc', observedAt: '2026-08-10T16:00:00Z', activeMinutes: 45 },
  { employeeId: 'employee-anna', observedAt: '2026-08-11T16:00:00Z', activeMinutes: 60 },
];

export const mockShiftQueueObservations = [
  { categoryId: 'category-coffee', observedAt: '2026-08-10T16:00:00Z', observedMinutes: 30, waitingItemUnits: 2 },
  { categoryId: 'category-coffee', observedAt: '2026-08-10T16:30:00Z', observedMinutes: 30, waitingItemUnits: 5 },
  { categoryId: 'category-cocktails', observedAt: '2026-08-14T20:00:00Z', observedMinutes: 60, waitingItemUnits: 7 },
];

const mockShiftOptions = {
  fromDate: '2026-08-10', toDate: '2026-08-16',
  timeZone: 'Europe/Skopje', businessDayCutoff: '04:00',
  opensAt: '16:00', closesAt: '02:00',
};

export const mockWorkloadHeatmapResult = buildShiftWorkloadHeatmapRows(
  mockShiftIncomingRows, mockShiftOptions,
);
export const mockStaffingWorkloadResult = buildShiftStaffingWorkloadBuckets(
  mockShiftStaffingRows, mockShiftIncomingRows, mockShiftOptions,
);
export const mockPileUpResult = buildShiftPileUpPoints(
  mockShiftQueueObservations, mockShiftOptions,
);
export const mockDayOfWeekResult = buildShiftDayOfWeekItems(
  mockShiftCompletedRows, { ...mockShiftOptions, weekday: 'Monday' },
);
