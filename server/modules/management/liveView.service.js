'use strict';

const prisma = require('../../config/prisma');
const { computeCurrentBusinessWindow } = require('../../lib/businessWindow');

function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? Math.round((sorted[mid - 1] + sorted[mid]) / 2) : sorted[mid];
}

function minutesBetween(a, b) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000);
}

const liveViewService = {
  async getLiveView(establishment) {
    const establishmentId = establishment.id;
    const { start, end } = computeCurrentBusinessWindow(establishment);

    const [stations, openSessions] = await Promise.all([
      prisma.station.findMany({ where: { establishmentId, isActive: true }, orderBy: { displayOrder: 'asc' } }),
      prisma.workSession.findMany({ where: { establishmentId, endedAt: null }, include: { employee: true } }),
    ]);

    const waitingTicketCount = await prisma.stationTicket.count({
      where: { currentState: 'NEW', station: { establishmentId } },
    });

    const stationCards = await Promise.all(
      stations.map(async (station) => {
        const [assignment, waiting, inProgressTickets, completedLines] = await Promise.all([
          prisma.tabletStationAssignment.findFirst({
            where: { stationId: station.id, endedAt: null },
            orderBy: { assignedAt: 'desc' },
            include: { defaultEmployee: true },
          }),
          prisma.stationTicket.count({ where: { stationId: station.id, currentState: 'NEW' } }),
          prisma.stationTicket.findMany({
            where: { stationId: station.id, currentState: 'ACCEPTED' },
            orderBy: { firstAcceptedAt: 'desc' },
            include: { responsibilities: { where: { endedAt: null }, include: { employee: true } } },
          }),
          prisma.stationTicketLine.findMany({
            where: {
              removedAt: null,
              stationTicket: { stationId: station.id, currentState: 'COMPLETED', completedAt: { gte: start, lt: end } },
            },
          }),
        ]);

        // Simplification (not specified by the contract): if several
        // tickets are ACCEPTED at once (multiple tablets/workers sharing a
        // station), the card shows only the most recently accepted one.
        const activeTicket = inProgressTickets[0];

        return {
          id: station.id,
          type: station.code,
          name: station.name,
          designatedWorker: assignment ? { name: assignment.defaultEmployee.displayName } : null,
          completedItemUnits: completedLines.reduce((sum, l) => sum + Number(l.routedQuantity), 0),
          waitingTicketCount: waiting,
          inProgressTicketCount: inProgressTickets.length,
          activeTicket: activeTicket
            ? {
                id: activeTicket.id,
                responsibleEmployee: activeTicket.responsibilities[0]
                  ? { name: activeTicket.responsibilities[0].employee.displayName }
                  : null,
              }
            : null,
        };
      }),
    );

    const employeeCards = await Promise.all(
      openSessions.map(async (session) => {
        const [assignment, openResponsibility, completedEvents] = await Promise.all([
          prisma.tabletStationAssignment.findFirst({
            where: { workSessionId: session.id, endedAt: null },
            include: { station: true },
          }),
          prisma.ticketResponsibility.findFirst({
            where: { employeeId: session.employeeId, endedAt: null },
            include: { stationTicket: true },
          }),
          prisma.workflowEvent.findMany({
            where: {
              employeeId: session.employeeId,
              eventType: 'COMPLETED',
              occurredAt: { gte: start, lt: end },
            },
            include: { stationTicket: { include: { stationTicketLines: { where: { removedAt: null } } } } },
          }),
        ]);

        const prepMinutes = completedEvents
          .map((e) => e.stationTicket)
          .filter((t) => t.firstAcceptedAt && t.completedAt)
          .map((t) => minutesBetween(t.firstAcceptedAt, t.completedAt));

        const completedItemUnits = completedEvents.reduce(
          (sum, e) => sum + e.stationTicket.stationTicketLines.reduce((s, l) => s + Number(l.routedQuantity), 0),
          0,
        );

        return {
          id: session.employeeId,
          name: session.employee.displayName,
          sessionStartedAt: session.startedAt,
          station: assignment ? { name: assignment.station.name } : null,
          currentTicket: openResponsibility ? { id: openResponsibility.stationTicket.id } : null,
          completedTicketCount: completedEvents.length,
          completedItemUnits,
          medianPreparationMinutes: median(prepMinutes),
        };
      }),
    );

    return {
      summary: {
        registeredStationCount: stations.length,
        onShiftEmployeeCount: openSessions.length,
        waitingTicketCount,
      },
      stations: stationCards,
      employees: employeeCards,
    };
  },
};

module.exports = liveViewService;