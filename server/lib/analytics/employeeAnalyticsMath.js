'use strict';

const {
  generateSalesTrendBuckets,
  getSalesTrendBucketStart,
  formatSalesTrendBucketLabel,
  determineSalesTrendBinSize,
  getRowAnalyticsBucketStart,
} = require('./productAnalyticsMath');

const MINUTE_MS = 60_000;
const EMPLOYEE_COLORS = ['#34d399', '#60a5fa', '#a78bfa', '#f472b6', '#facc15', '#fb923c', '#2dd4bf', '#e879f9'];

function roundNumber(value, places = 1) {
  const multiplier = 10 ** places;
  return Math.round((Number(value) + Number.EPSILON) * multiplier) / multiplier;
}

function calculateMedian(values) {
  const sorted = values.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function durationMinutes(startedAt, endedAt) {
  if (!startedAt || !endedAt) return null;
  const start = new Date(startedAt).getTime();
  const end = new Date(endedAt).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null;
  return (end - start) / MINUTE_MS;
}

function filterByBusinessPeriod(
  rows,
  options,
  field = 'businessDate',
) {
  const allowedDays = new Set(
    generateSalesTrendBuckets(
      options.fromDate,
      options.toDate,
      'day',
    ),
  );

  return rows.filter((row) => {
    if (!row[field]) {
      return false;
    }

    /*
     * Completed ticket rows imaat businessDate.
     * Observations kako inactive-time seuste koristat timestamp.
     */
    const rowDay =
      field === 'businessDate'
        ? getRowAnalyticsBucketStart(
            row,
            'day',
            options,
          )
        : getSalesTrendBucketStart(
            row[field],
            'day',
            options,
          );

    return allowedDays.has(rowDay);
  });
}

function uniqueEmployeeTickets(rows) {
  const tickets = new Map();
  for (const row of rows) {
    if (!row.ticketId || !row.employeeId || !row.employeeName) continue;
    const minutes = durationMinutes(row.preparationStartedAt, row.completedAt);
    if (minutes === null) continue;
    const key = `${row.employeeId}|${row.ticketId}`;
    if (!tickets.has(key)) {
      tickets.set(key, { ticketId: row.ticketId, employeeId: row.employeeId, employeeName: row.employeeName, preparationMinutes: minutes, completedAt: row.completedAt });
    }
  }
  return [...tickets.values()];
}

function employeeCatalog(...groups) {
  const result = new Map();
  for (const rows of groups) {
    for (const row of rows) {
      if (row.employeeId && row.employeeName) result.set(row.employeeId, { employeeId: row.employeeId, employeeName: row.employeeName });
    }
  }
  return result;
}

function employeeColor(index) {
  return EMPLOYEE_COLORS[index % EMPLOYEE_COLORS.length];
}

function buildEmployeeDashboardResponse(rawRows, options) {
  const { employeeId, minimumRelevantTickets = 5, comparisonLimit = 3 } = options;
  if (!employeeId) throw new Error('employeeId is required.');

  const selectedEmployee = employeeCatalog(rawRows).get(employeeId);
  if (!selectedEmployee) throw new Error('Unknown employee.');

  const rows = filterByBusinessPeriod(rawRows, options);
  const employeeTickets = uniqueEmployeeTickets(rows).filter((t) => t.employeeId === employeeId);
  const seen = new Set();
  const products = new Map();

  for (const row of rows) {
    if (!row.productId || !row.productName) continue;
    const minutes = durationMinutes(row.preparationStartedAt, row.completedAt);
    const key = `${row.productId}|${row.employeeId}|${row.ticketId}`;
    if (minutes === null || seen.has(key)) continue;
    seen.add(key);
    if (!products.has(row.productId)) products.set(row.productId, { productId: row.productId, productName: row.productName, bar: [], employee: [] });
    const product = products.get(row.productId);
    product.bar.push(minutes);
    if (row.employeeId === employeeId) product.employee.push(minutes);
  }

  const comparisons = [...products.values()]
    .filter((p) => p.employee.length >= minimumRelevantTickets)
    .map((p) => {
      const employeeMedian = calculateMedian(p.employee);
      const barMedian = calculateMedian(p.bar);
      return {
        productId: p.productId,
        productName: p.productName,
        relevantTicketCount: p.employee.length,
        employeeMedianMinutes: roundNumber(employeeMedian),
        barMedianMinutes: roundNumber(barMedian),
        relativeDifferencePercentage: roundNumber(((employeeMedian - barMedian) / barMedian) * 100),
      };
    });

  const byDifferenceThenName = (a, b) => a.relativeDifferencePercentage - b.relativeDifferencePercentage || a.productName.localeCompare(b.productName);

  return {
    employee: { name: selectedEmployee.employeeName },
    summary: {
      finishedTickets: employeeTickets.length,
      medianTicketMinutes: roundNumber(calculateMedian(employeeTickets.map((t) => t.preparationMinutes)) ?? 0),
      comparedProducts: comparisons.length,
    },
    bestItems: comparisons.filter((i) => i.relativeDifferencePercentage <= 0).sort(byDifferenceThenName).slice(0, comparisonLimit),
    worstItems: comparisons.filter((i) => i.relativeDifferencePercentage > 0).sort((a, b) => byDifferenceThenName(b, a)).slice(0, comparisonLimit),
  };
}

function workedMinutesByEmployee(sessions) {
  const totals = new Map();
  for (const session of sessions) {
    const minutes = Number.isFinite(Number(session.workedMinutes)) ? Number(session.workedMinutes) : durationMinutes(session.startedAt, session.endedAt);
    if (!session.employeeId || !session.employeeName || !minutes || minutes <= 0) continue;
    const current = totals.get(session.employeeId) ?? { employeeId: session.employeeId, employeeName: session.employeeName, workedMinutes: 0 };
    current.workedMinutes += minutes;
    totals.set(session.employeeId, current);
  }
  return totals;
}

function buildEmployeeSpeedThroughputItems(rawRows, sessions, options) {
  const rows = filterByBusinessPeriod(rawRows, options);
  const tickets = uniqueEmployeeTickets(rows);
  const worked = workedMinutesByEmployee(sessions);
  const employees = employeeCatalog(rows, sessions);

  return [...employees.values()]
    .map((employee, index) => {
      const employeeTickets = tickets.filter((t) => t.employeeId === employee.employeeId);
      const minutes = worked.get(employee.employeeId)?.workedMinutes ?? 0;
      if (employeeTickets.length === 0 || minutes <= 0) return null;
      return {
        employeeName: employee.employeeName,
        color: employeeColor(index),
        finishedTicketsPerHour: roundNumber(employeeTickets.length / (minutes / 60), 2),
        medianTicketMinutes: roundNumber(calculateMedian(employeeTickets.map((t) => t.preparationMinutes))),
        finishedTickets: employeeTickets.length,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.employeeName.localeCompare(b.employeeName));
}

function buildEmployeeInactivityQueueItems(observations, options) {
  const rows = filterByBusinessPeriod(observations, options, 'observedAt');
  const totals = new Map();
  for (const row of rows) {
    const minutes = Number.isFinite(Number(row.observedMinutes)) ? Number(row.observedMinutes) : durationMinutes(row.observedAt, row.observedUntil);
    const queueLength = Number(row.waitingQueueLength ?? row.waitingTicketCount);
    if (!row.employeeId || !row.employeeName || !row.stationName || !minutes || minutes <= 0 || !Number.isFinite(queueLength) || queueLength <= 0) continue;
    const employeeStationKey = `${row.employeeId}|${row.stationId ?? row.stationName}`;
    const current = totals.get(employeeStationKey) ?? { employeeName: row.employeeName, stationName: row.stationName, queueActiveMinutes: 0, inactiveMinutes: 0, weightedQueue: 0 };
    current.queueActiveMinutes += minutes;
    current.weightedQueue += queueLength * minutes;
    if (!row.hasActiveTicket) current.inactiveMinutes += minutes;
    totals.set(employeeStationKey, current);
  }
  return [...totals.values()]
    .map((item, index) => ({
      employeeName: item.employeeName,
      color: employeeColor(index),
      stationName: item.stationName,
      averageQueueLength: roundNumber(item.weightedQueue / item.queueActiveMinutes),
      inactiveQueueTimePercentage: roundNumber((item.inactiveMinutes / item.queueActiveMinutes) * 100),
      queueActiveMinutes: Math.round(item.queueActiveMinutes),
    }))
    .sort((a, b) => a.employeeName.localeCompare(b.employeeName));
}

function buildEmployeeTicketTimeDistributionItems(rawRows, options) {
  const { selectedEmployeeIds = [], minimumRelevantTickets = 5, maximumSelectedEmployees = 8 } = options;
  const selected = [...new Set(selectedEmployeeIds)];
  if (selected.length > maximumSelectedEmployees) throw new Error(`Select no more than ${maximumSelectedEmployees} employees.`);

  const selectedSet = new Set(selected);
  const tickets = uniqueEmployeeTickets(filterByBusinessPeriod(rawRows, options)).filter((t) => selectedSet.size === 0 || selectedSet.has(t.employeeId));
  const grouped = new Map();
  for (const ticket of tickets) {
    if (!grouped.has(ticket.employeeId)) grouped.set(ticket.employeeId, []);
    grouped.get(ticket.employeeId).push(ticket);
  }

  const excludedEmployeeNames = [...grouped.values()].filter((t) => t.length < minimumRelevantTickets).map((t) => t[0].employeeName);

  const items = [...grouped.values()]
    .filter((t) => t.length >= minimumRelevantTickets)
    .flatMap((t) => t.map((ticket) => ({ employeeName: ticket.employeeName, preparationMinutes: roundNumber(ticket.preparationMinutes) })));

  return { items, excludedEmployeeNames };
}

function buildEmployeeCompletionTimeTrendResponse(rawRows, options) {
  const {
    productId,
    productName: catalogProductName,
    catalogEmployees = [],
    selectedEmployeeIds = [],
    maximumSelectedEmployees = 5,
    businessDayCutoff,
  } = options;
  if (!productId) throw new Error('productId is required.');

  const selected = [...new Set(selectedEmployeeIds)];
  if (selected.length > maximumSelectedEmployees) throw new Error(`Select no more than ${maximumSelectedEmployees} employees.`);

  const rows = filterByBusinessPeriod(rawRows, options).filter((row) => row.productId === productId);
  const productName =
    rows[0]?.productName ??
    rawRows.find((row) => row.productId === productId)?.productName ??
    catalogProductName;
  if (!productName) throw new Error('Unknown product.');

  const employees = employeeCatalog(rows);
  const catalogEmployeesById = new Map(
    catalogEmployees.map((employee) => [
      employee.id,
      {
        employeeId: employee.id,
        employeeName: employee.name,
      },
    ]),
  );

  const employeeIds = selected.length > 0
    ? selected
    : [...employees.keys()].slice(0, maximumSelectedEmployees);
  const binSize = determineSalesTrendBinSize(options.fromDate, options.toDate);
  const buckets = generateSalesTrendBuckets(options.fromDate, options.toDate, binSize);
  const values = new Map();
  const seen = new Set();

  for (const row of rows) {
    if (!employeeIds.includes(row.employeeId)) continue;
    const ticketKey = `${row.employeeId}|${row.ticketId}`;
    if (seen.has(ticketKey)) continue;
    const minutes = durationMinutes(row.preparationStartedAt, row.completedAt);
    if (minutes === null) continue;
    seen.add(ticketKey);
    const bucket = getRowAnalyticsBucketStart(row, binSize, options);
    const key = `${row.employeeId}|${bucket}`;
    if (!values.has(key)) values.set(key, []);
    values.get(key).push(minutes);
  }

  return {
    product: { name: productName },
    series: employeeIds.map((employeeId, index) => {
      const employee =
        employees.get(employeeId) ??
        catalogEmployeesById.get(employeeId);
      if (!employee) throw new Error(`Unknown selected employee: ${employeeId}`);
      return {
        employeeName: employee.employeeName,
        color: employeeColor(index),
        points: buckets.map((bucket) => {
          const median = calculateMedian(values.get(`${employeeId}|${bucket}`) ?? []);
          return { bucketLabel: formatSalesTrendBucketLabel(bucket, binSize, businessDayCutoff), medianMinutes: median === null ? null : roundNumber(median) };
        }),
      };
    }),
  };
}

module.exports = {
  buildEmployeeDashboardResponse,
  buildEmployeeSpeedThroughputItems,
  buildEmployeeInactivityQueueItems,
  buildEmployeeTicketTimeDistributionItems,
  buildEmployeeCompletionTimeTrendResponse,
};
