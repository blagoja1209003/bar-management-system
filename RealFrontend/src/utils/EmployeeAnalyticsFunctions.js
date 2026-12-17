/*
============================================================
FUNKCII ZA ANALITIKA NA VRABOTENI
============================================================

Ovde koristime tri razlicni tipovi na incoming redovi. Tie ne se isti
objekti i ne se prakjaat vo sekoja funkcija.

1. `rawRows` / completed product rows
Eden red znaci: ovoj proizvod se pojavil na ovoj zavrsen station ticket,
a tiketot bil odgovornost na ovoj vraboten.
{
  ticketId: 'ticket-101',
  employeeId: 'employee-peter',
  employeeName: 'Peter',
  productId: 'product-espresso',
  productName: 'Espresso',
  stationAvailableAt: '2026-08-10T18:00:00.000Z',
  completedAt: '2026-08-10T18:04:00.000Z'
}
Ako ticket-101 sodrzi Espresso i Cappuccino, rawRows ima dva reda so
isto ticketId. Zatoa pred broenje gi trgame duplikatite po employeeId +
ticketId. Vremeto tuka e vreme na celiot tiket, ne izolirano vreme samo
za proizvodot.

2. `sessions` / work-session rows
Eden red znaci kolku vreme eden vraboten bil na smena vo baraniot period:
{
  employeeId: 'employee-peter',
  employeeName: 'Peter',
  workedMinutes: 420
}
Moze namesto workedMinutes da stignat startedAt i endedAt, no vo produkcija
e podobro query-to da go presece session intervalot i da dade workedMinutes.

3. `observations` / queue interval rows
Eden red znaci deka istata queue sostojba vazela odreden broj minuti:
{
  employeeId: 'employee-peter',
  employeeName: 'Peter',
  stationName: 'Coffee',
  observedAt: '2026-08-12T20:00:00.000Z',
  observedMinutes: 30,
  waitingQueueLength: 3,
  hasActiveTicket: false
}

Zaednickite period `options` izgledaat vaka:
{
  fromDate: '2026-08-10',
  toDate: '2026-08-16',
  timeZone: 'Europe/Skopje',
  businessDayCutoff: '04:00'
}
Specifichnite options se napisani nad sekoja glavna build funkcija.

Za sega logikata e citliva i testirliva vo JavaScript. Filtriranjeto po
bar i period, intervalite i pogolemite COUNT/GROUP BY/percentile raboti
podocna verojatno ke bide podobro da se izvrshuvaat vo PostgreSQL.
*/

import {
  formatSalesTrendBucketLabel,
  generateSalesTrendBuckets,
  getSalesTrendBucketStart,
  determineSalesTrendBinSize
} from './ProductAnalyticsFunctions.js';

const MINUTE_MS = 60_000;
const EMPLOYEE_COLORS = [
  '#34d399', '#60a5fa', '#a78bfa', '#f472b6',
  '#facc15', '#fb923c', '#2dd4bf', '#e879f9',
];

/* 1. ZAEDNICKI MALI POMOSNI FUNKCII */

function roundNumber(value, places = 1) {
  const multiplier = 10 ** places;
  return Math.round((Number(value) + Number.EPSILON) * multiplier) / multiplier;
}

/* Ja vrakja srednata vrednost, odnosno medijanata. */
export function calculateMedian(values) {
  const sorted = values.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function durationMinutes(startedAt, endedAt) {
  const start = new Date(startedAt).getTime();
  const end = new Date(endedAt).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;
  return (end - start) / MINUTE_MS;
}

function filterByBusinessPeriod(rows, options, field = 'completedAt') {
  const allowedDays = new Set(
    generateSalesTrendBuckets(options.fromDate, options.toDate, 'day'),
  );
  return rows.filter((row) => {
    if (!row[field]) return false;
    const day = getSalesTrendBucketStart(row[field], 'day', options);
    return allowedDays.has(day);
  });
}

/* Od povekje product-line redovi pravi eden red po tiket i vraboten. */
function uniqueEmployeeTickets(rows) {
  const tickets = new Map();
  for (const row of rows) {
    if (!row.ticketId || !row.employeeId || !row.employeeName) continue;
    const minutes = durationMinutes(row.stationAvailableAt, row.completedAt);
    if (minutes === null) continue;
    const key = `${row.employeeId}|${row.ticketId}`;
    if (!tickets.has(key)) {
      tickets.set(key, {
        ticketId: row.ticketId,
        employeeId: row.employeeId,
        employeeName: row.employeeName,
        preparationMinutes: minutes,
        completedAt: row.completedAt,
      });
    }
  }
  return [...tickets.values()];
}

function employeeCatalog(...groups) {
  const result = new Map();
  for (const rows of groups) {
    for (const row of rows) {
      if (row.employeeId && row.employeeName) {
        result.set(row.employeeId, {
          employeeId: row.employeeId,
          employeeName: row.employeeName,
        });
      }
    }
  }
  return result;
}

function employeeColor(index) {
  return EMPLOYEE_COLORS[index % EMPLOYEE_COLORS.length];
}

/* 2. PER-EMPLOYEE DASHBOARD */

/*
GLAVNA FUNKCIJA ZA PER-EMPLOYEE DASHBOARD.

VLEZ:
- rawRows: completed product rows od primerot na vrvot
- options: period options plus:
  { employeeId: 'employee-peter', minimumRelevantTickets: 5,
    comparisonLimit: 3 }

IZLEZ:
{
  employee: { name },
  summary: { finishedTickets, medianTicketMinutes, comparedProducts },
  bestItems: [...],
  worstItems: [...]
}
Za sekoj proizvod ja sporeduva medianata na izbraniot vraboten so
medianata na celiot bar. Proizvod bez minimumRelevantTickets za toj
vraboten ne se koristi za best/worst zaklucok.
*/
export function buildEmployeeDashboardResponse(rawRows, options) {
  const {
    employeeId,
    minimumRelevantTickets = 5,
    comparisonLimit = 3,
  } = options;
  if (!employeeId) throw new Error('employeeId is required.');

  const selectedEmployee = employeeCatalog(rawRows).get(employeeId);
  if (!selectedEmployee) throw new Error('Unknown employee.');

  const rows = filterByBusinessPeriod(rawRows, options);
  const employeeTickets = uniqueEmployeeTickets(rows)
    .filter((ticket) => ticket.employeeId === employeeId);
  const seen = new Set();
  const products = new Map();

  for (const row of rows) {
    if (!row.productId || !row.productName) continue;
    const minutes = durationMinutes(row.stationAvailableAt, row.completedAt);
    const key = `${row.productId}|${row.employeeId}|${row.ticketId}`;
    if (minutes === null || seen.has(key)) continue;
    seen.add(key);
    if (!products.has(row.productId)) {
      products.set(row.productId, {
        productId: row.productId,
        productName: row.productName,
        bar: [],
        employee: [],
      });
    }
    const product = products.get(row.productId);
    product.bar.push(minutes);
    if (row.employeeId === employeeId) product.employee.push(minutes);
  }

  const comparisons = [...products.values()]
    .filter((product) => product.employee.length >= minimumRelevantTickets)
    .map((product) => {
      const employeeMedian = calculateMedian(product.employee);
      const barMedian = calculateMedian(product.bar);
      return {
        productId: product.productId,
        productName: product.productName,
        relevantTicketCount: product.employee.length,
        employeeMedianMinutes: roundNumber(employeeMedian),
        barMedianMinutes: roundNumber(barMedian),
        relativeDifferencePercentage: roundNumber(
          ((employeeMedian - barMedian) / barMedian) * 100,
        ),
      };
    });

  const byDifferenceThenName = (a, b) =>
    a.relativeDifferencePercentage - b.relativeDifferencePercentage ||
    a.productName.localeCompare(b.productName);

  return {
    employee: { name: selectedEmployee.employeeName },
    summary: {
      finishedTickets: employeeTickets.length,
      medianTicketMinutes: roundNumber(
        calculateMedian(employeeTickets.map((ticket) => ticket.preparationMinutes)) ?? 0,
      ),
      comparedProducts: comparisons.length,
    },
    bestItems: comparisons
      .filter((item) => item.relativeDifferencePercentage <= 0)
      .sort(byDifferenceThenName)
      .slice(0, comparisonLimit),
    worstItems: comparisons
      .filter((item) => item.relativeDifferencePercentage > 0)
      .sort((a, b) => byDifferenceThenName(b, a))
      .slice(0, comparisonLimit),
  };
}

/* 3. SPEED VS THROUGHPUT */

/*
VLEZ: sessions redovi od primerot na vrvot.
IZLEZ: vnatrešna Map po employeeId so vkupno workedMinutes.
Ako query-to ne dade workedMinutes, probuvame od startedAt i endedAt.
Intervalite treba da bidat presecheni na baraniot period pred da dojdat.
*/
function workedMinutesByEmployee(sessions) {
  const totals = new Map();
  for (const session of sessions) {
    const minutes = Number.isFinite(Number(session.workedMinutes))
      ? Number(session.workedMinutes)
      : durationMinutes(session.startedAt, session.endedAt);
    if (!session.employeeId || !session.employeeName || !minutes || minutes <= 0) continue;
    const current = totals.get(session.employeeId) ?? {
      employeeId: session.employeeId,
      employeeName: session.employeeName,
      workedMinutes: 0,
    };
    current.workedMinutes += minutes;
    totals.set(session.employeeId, current);
  }
  return totals;
}

/*
GLAVNA FUNKCIJA ZA SPEED VS THROUGHPUT.

VLEZ:
- rawRows: completed product rows
- sessions: work-session rows
- options: zaednickite period options

IZLEZ: po edna scatter tocka za vraboten:
[{ employeeName, color, finishedTicketsPerHour, medianTicketMinutes,
   finishedTickets }]
X vrednosta e finishedTicketsPerHour, Y e medianTicketMinutes.
*/
export function buildEmployeeSpeedThroughputItems(rawRows, sessions, options) {
  const rows = filterByBusinessPeriod(rawRows, options);
  const tickets = uniqueEmployeeTickets(rows);
  const worked = workedMinutesByEmployee(sessions);
  const employees = employeeCatalog(rows, sessions);

  return [...employees.values()].map((employee, index) => {
    const employeeTickets = tickets.filter((ticket) => ticket.employeeId === employee.employeeId);
    const minutes = worked.get(employee.employeeId)?.workedMinutes ?? 0;
    if (employeeTickets.length === 0 || minutes <= 0) return null;
    return {
      employeeName: employee.employeeName,
      color: employeeColor(index),
      finishedTicketsPerHour: roundNumber(employeeTickets.length / (minutes / 60), 2),
      medianTicketMinutes: roundNumber(
        calculateMedian(employeeTickets.map((ticket) => ticket.preparationMinutes)),
      ),
      finishedTickets: employeeTickets.length,
    };
  }).filter(Boolean).sort((a, b) => a.employeeName.localeCompare(b.employeeName));
}

/* 4. INACTIVITY VS QUEUE */

/*
GLAVNA FUNKCIJA ZA INACTIVITY VS QUEUE.

VLEZ:
- observations: queue interval rows od primerot na vrvot
- options: zaednickite period options

IZLEZ: po edna scatter tocka za vraboten:
[{ employeeName, stationName, averageQueueLength,
   inactiveQueueTimePercentage, queueActiveMinutes, color }]
Se broi neaktivnost samo dodeka queueLength e pogolemo od 0. Prosekot e
vremenski teziniran, pa sostojba od 60 minuti ima pogolema tezina od 5.
*/
export function buildEmployeeInactivityQueueItems(observations, options) {
  const rows = filterByBusinessPeriod(observations, options, 'observedAt');
  const totals = new Map();
  for (const row of rows) {
    const minutes = Number.isFinite(Number(row.observedMinutes))
      ? Number(row.observedMinutes)
      : durationMinutes(row.observedAt, row.observedUntil);
    const queueLength = Number(row.waitingQueueLength ?? row.waitingTicketCount);
    if (!row.employeeId || !row.employeeName || !row.stationName ||
        !minutes || minutes <= 0 || !Number.isFinite(queueLength) || queueLength <= 0) continue;
    const current = totals.get(row.employeeId) ?? {
      employeeName: row.employeeName,
      stationName: row.stationName,
      queueActiveMinutes: 0,
      inactiveMinutes: 0,
      weightedQueue: 0,
    };
    current.queueActiveMinutes += minutes;
    current.weightedQueue += queueLength * minutes;
    if (!row.hasActiveTicket) current.inactiveMinutes += minutes;
    totals.set(row.employeeId, current);
  }
  return [...totals.values()].map((item, index) => ({
    employeeName: item.employeeName,
    color: employeeColor(index),
    stationName: item.stationName,
    averageQueueLength: roundNumber(item.weightedQueue / item.queueActiveMinutes),
    inactiveQueueTimePercentage: roundNumber(
      (item.inactiveMinutes / item.queueActiveMinutes) * 100,
    ),
    queueActiveMinutes: Math.round(item.queueActiveMinutes),
  })).sort((a, b) => a.employeeName.localeCompare(b.employeeName));
}

/* 5. TICKET-TIME DISTRIBUTION */

/*
GLAVNA FUNKCIJA ZA TICKET-TIME DISTRIBUTION.

VLEZ:
- rawRows: completed product rows
- options: period options plus:
  { selectedEmployeeIds: ['employee-peter'], minimumRelevantTickets: 5,
    maximumSelectedEmployees: 8 }
  Prazna selectedEmployeeIds lista znaci site vraboteni.

IZLEZ: po eden observation red za sekoj unikaten tiket:
[{ employeeName: 'Peter', preparationMinutes: 4.2 }]
Nivo box plotot od ovie observations sam gi presmetuva medianata,
kvartilite, minimumot, maksimumot i outliers.
*/
export function buildEmployeeTicketTimeDistributionItems(rawRows, options) {
  const {
    selectedEmployeeIds = [],
    minimumRelevantTickets = 5,
    maximumSelectedEmployees = 8,
  } = options;
  const selected = [...new Set(selectedEmployeeIds)];
  if (selected.length > maximumSelectedEmployees) {
    throw new Error(`Select no more than ${maximumSelectedEmployees} employees.`);
  }
  const selectedSet = new Set(selected);
  const tickets = uniqueEmployeeTickets(filterByBusinessPeriod(rawRows, options))
    .filter((ticket) => selectedSet.size === 0 || selectedSet.has(ticket.employeeId));
  const grouped = new Map();
  for (const ticket of tickets) {
    if (!grouped.has(ticket.employeeId)) grouped.set(ticket.employeeId, []);
    grouped.get(ticket.employeeId).push(ticket);
  }
  return [...grouped.values()]
    .filter((employeeTickets) => employeeTickets.length >= minimumRelevantTickets)
    .flatMap((employeeTickets) => employeeTickets.map((ticket) => ({
      employeeName: ticket.employeeName,
      preparationMinutes: roundNumber(ticket.preparationMinutes),
    })));
}

/* 6. COMPLETION-TIME TREND */

/*
GLAVNA FUNKCIJA ZA COMPLETION-TIME TREND.

VLEZ:
- rawRows: completed product rows
- options: period options plus:
  { productId: 'product-espresso',
    selectedEmployeeIds: ['employee-peter', 'employee-marc'],
    maximumSelectedEmployees: 5 }
  Prazna employee lista znaci site vraboteni sto se vo relevantnite redovi.

IZLEZ:
{
  product: { name },
  series: [{ employeeName, color,
             points: [{ bucketLabel, medianMinutes }] }]
}
Sekoj vraboten e posebna linija. Den bez tiket ostanuva null; 0 bi znacelo
deka tiketot bil zavrsen vednas, sto ne e isto.
*/
export function buildEmployeeCompletionTimeTrendResponse(rawRows, options) {
  const {
    productId,
    selectedEmployeeIds = [],
    maximumSelectedEmployees = 5,
    businessDayCutoff,
  } = options;
  if (!productId) throw new Error('productId is required.');
  const selected = [...new Set(selectedEmployeeIds)];
  if (selected.length > maximumSelectedEmployees) {
    throw new Error(`Select no more than ${maximumSelectedEmployees} employees.`);
  }
  const rows = filterByBusinessPeriod(rawRows, options)
    .filter((row) => row.productId === productId);
  const productName = rows[0]?.productName ?? rawRows.find((row) => row.productId === productId)?.productName;
  if (!productName) throw new Error('Unknown product.');
  const employees = employeeCatalog(rows);
  const employeeIds = selected.length > 0 ? selected : [...employees.keys()];
  const binSize = determineSalesTrendBinSize(
  options.fromDate,
  options.toDate,);
  const buckets = generateSalesTrendBuckets(options.fromDate, options.toDate, binSize);
  const values = new Map();
  const seen = new Set();

  for (const row of rows) {
    if (!employeeIds.includes(row.employeeId)) continue;
    const ticketKey = `${row.employeeId}|${row.ticketId}`;
    if (seen.has(ticketKey)) continue;
    const minutes = durationMinutes(row.stationAvailableAt, row.completedAt);
    if (minutes === null) continue;
    seen.add(ticketKey);
    const bucket = getSalesTrendBucketStart(row.completedAt, binSize, options);
    const key = `${row.employeeId}|${bucket}`;
    if (!values.has(key)) values.set(key, []);
    values.get(key).push(minutes);
  }

  return {
    product: { name: productName },
    series: employeeIds.map((employeeId, index) => {
      const employee = employees.get(employeeId);
      if (!employee) throw new Error(`Unknown selected employee: ${employeeId}`);
      return {
        employeeName: employee.employeeName,
        color: employeeColor(index),
        points: buckets.map((bucket) => {
          const median = calculateMedian(values.get(`${employeeId}|${bucket}`) ?? []);
          return {
            bucketLabel: formatSalesTrendBucketLabel(bucket, binSize, businessDayCutoff),
            medianMinutes: median === null ? null : roundNumber(median),
          };
        }),
      };
    }),
  };
}

/* 7. MALI MOCK PRIMERI I RACNI PROVERKI */

const mockRows = [
  ['t1', 'employee-peter', 'Peter', 'espresso', 'Espresso', '2026-08-10T16:00:00Z', '2026-08-10T16:03:00Z'],
  ['t2', 'employee-peter', 'Peter', 'espresso', 'Espresso', '2026-08-11T16:00:00Z', '2026-08-11T16:02:00Z'],
  ['t3', 'employee-peter', 'Peter', 'cappuccino', 'Cappuccino', '2026-08-12T17:00:00Z', '2026-08-12T17:04:00Z'],
  ['t4', 'employee-peter', 'Peter', 'cappuccino', 'Cappuccino', '2026-08-13T17:00:00Z', '2026-08-13T17:05:00Z'],
  ['t5', 'employee-marc', 'Marc', 'espresso', 'Espresso', '2026-08-10T18:00:00Z', '2026-08-10T18:04:00Z'],
  ['t6', 'employee-marc', 'Marc', 'espresso', 'Espresso', '2026-08-11T18:00:00Z', '2026-08-11T18:05:00Z'],
  ['t7', 'employee-marc', 'Marc', 'cappuccino', 'Cappuccino', '2026-08-12T19:00:00Z', '2026-08-12T19:06:00Z'],
  ['t8', 'employee-marc', 'Marc', 'cappuccino', 'Cappuccino', '2026-08-13T19:00:00Z', '2026-08-13T19:07:00Z'],
];

export const mockEmployeeCompletedRows = mockRows.map(
  ([ticketId, employeeId, employeeName, productId, productName, stationAvailableAt, completedAt]) => ({
    ticketId, employeeId, employeeName, productId, productName, stationAvailableAt, completedAt,
  }),
);

export const mockEmployeeWorkSessions = [
  { employeeId: 'employee-peter', employeeName: 'Peter', workedMinutes: 420 },
  { employeeId: 'employee-marc', employeeName: 'Marc', workedMinutes: 450 },
];

export const mockEmployeeQueueObservations = [
  { employeeId: 'employee-peter', employeeName: 'Peter', stationName: 'Coffee', observedAt: '2026-08-12T20:00:00Z', observedMinutes: 30, waitingQueueLength: 3, hasActiveTicket: false },
  { employeeId: 'employee-peter', employeeName: 'Peter', stationName: 'Coffee', observedAt: '2026-08-12T20:30:00Z', observedMinutes: 30, waitingQueueLength: 2, hasActiveTicket: true },
  { employeeId: 'employee-marc', employeeName: 'Marc', stationName: 'Cocktails', observedAt: '2026-08-13T21:00:00Z', observedMinutes: 60, waitingQueueLength: 4, hasActiveTicket: true },
];

const mockOptions = {
  fromDate: '2026-08-10', toDate: '2026-08-16',
  timeZone: 'Europe/Skopje', businessDayCutoff: '04:00',
};

export const mockEmployeeDashboardResult = buildEmployeeDashboardResponse(
  mockEmployeeCompletedRows,
  { ...mockOptions, employeeId: 'employee-peter', minimumRelevantTickets: 2 },
);
export const mockEmployeeSpeedThroughputResult = buildEmployeeSpeedThroughputItems(
  mockEmployeeCompletedRows, mockEmployeeWorkSessions, mockOptions,
);
export const mockEmployeeInactivityQueueResult = buildEmployeeInactivityQueueItems(
  mockEmployeeQueueObservations, mockOptions,
);
export const mockEmployeeTicketDistributionResult = buildEmployeeTicketTimeDistributionItems(
  mockEmployeeCompletedRows,
  { ...mockOptions, selectedEmployeeIds: ['employee-peter', 'employee-marc'], minimumRelevantTickets: 2 },
);
export const mockEmployeeCompletionTrendResult = buildEmployeeCompletionTimeTrendResponse(
  mockEmployeeCompletedRows,
  { ...mockOptions, productId: 'espresso', selectedEmployeeIds: ['employee-peter', 'employee-marc'] },
);
