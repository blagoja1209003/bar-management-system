'use strict';

const prisma = require('../../config/prisma');
const { resolveDateRange } = require('../../lib/businessWindow');
const employeeRepository = require('../identity/employee.repository');
const stationRepository = require('../stations/station.repository');

function minutesBetween(a, b) {
  if (!a || !b) return null;
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000);
}

function buildItemSummary(lines) {
  const counts = new Map();
  let totalUnits = 0;
  for (const line of lines) {
    const name = line.orderLine?.sourceItemName || 'Item';
    const qty = Number(line.routedQuantity);
    counts.set(name, (counts.get(name) || 0) + qty);
    totalUnits += qty;
  }
  const summary = Array.from(counts.entries())
    .map(([name, qty]) => `${qty}\u00d7 ${name}`)
    .join(', ');
  return { itemSummary: summary, itemUnits: totalUnits };
}

const ticketHistoryService = {
  async getFilterOptions(establishmentId) {
    const [stations, activeEmployees, historicalEmployeeIds] = await Promise.all([
      stationRepository.list(establishmentId, { activeOnly: false }),
      employeeRepository.list(establishmentId, { skip: 0, take: 1000 }),
      prisma.workflowEvent.findMany({
        where: { eventType: 'COMPLETED', stationTicket: { station: { establishmentId } } },
        distinct: ['employeeId'],
        select: { employeeId: true },
      }),
    ]);

    const byId = new Map();
    for (const e of activeEmployees) byId.set(e.id, { id: e.id, name: e.displayName });

    const missingIds = historicalEmployeeIds.map((r) => r.employeeId).filter((id) => id && !byId.has(id));
    if (missingIds.length > 0) {
      const extra = await prisma.employee.findMany({ where: { id: { in: missingIds } } });
      for (const e of extra) byId.set(e.id, { id: e.id, name: e.displayName });
    }

    return {
      stations: stations.map((s) => ({ id: s.id, name: s.name })),
      employees: Array.from(byId.values()),
    };
  },

  async getCompletedTicketHistory(establishment, { datePreset, fromDate, toDate, stationId, employeeId, page, pageSize }) {
    const { from, to } = resolveDateRange(establishment, { datePreset, fromDate, toDate });
    const toExclusive = new Date(to.getTime() + 24 * 60 * 60 * 1000);

    const where = {
      currentState: 'COMPLETED',
      station: { establishmentId: establishment.id, ...(stationId && stationId !== 'all' ? { id: stationId } : {}) },
      barOrder: { businessDate: { gte: from, lt: toExclusive } },
      ...(employeeId && employeeId !== 'all'
        ? { workflowEvents: { some: { eventType: 'COMPLETED', employeeId } } }
        : {}),
    };

    const [totalItems, tickets] = await Promise.all([
      prisma.stationTicket.count({ where }),
      prisma.stationTicket.findMany({
        where,
        orderBy: { completedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          station: true,
          barOrder: { include: { barTable: true } },
          stationTicketLines: { where: { removedAt: null }, include: { orderLine: true } },
          workflowEvents: { where: { eventType: 'COMPLETED' }, include: { employee: true }, take: 1 },
        },
      }),
    ]);

    const items = tickets.map((t) => {
      const { itemSummary, itemUnits } = buildItemSummary(t.stationTicketLines);
      const completedEvent = t.workflowEvents[0];
      return {
        id: t.id,
        tableRef: t.barOrder?.barTable?.displayName || t.barOrder?.sourceTableReference || null,
        station: { id: t.station.id, name: t.station.name },
        responsibleEmployee: { name: completedEvent?.employee?.displayName || null },
        itemUnits,
        itemSummary,
        completedAt: t.completedAt,
        waitingMinutes: minutesBetween(t.stationAvailableAt, t.firstAcceptedAt),
        preparationMinutes: minutesBetween(t.firstAcceptedAt, t.completedAt),
      };
    });

    return {
      timeZone: establishment.ianaTimeZone,
      pagination: { page, totalItems, totalPages: Math.max(1, Math.ceil(totalItems / pageSize)) },
      items,
    };
  },
};

module.exports = ticketHistoryService;