'use strict';

const prisma = require('../../config/prisma');
const { splitIntoLocalHourSegments, sweepIntoHourClippedSegments } = require('../../lib/analytics/hourSegmentation');

async function getIncomingRows(establishmentId, { start, end }) {
  const lines = await prisma.stationTicketLine.findMany({
    where: { addedAt: { gte: start, lt: end }, stationTicket: { station: { establishmentId } } },
    include: { orderLine: { include: { mappedMenuItem: true } } },
  });
  return lines
    .filter((l) => l.orderLine.mappedMenuItem)
    .map((l) => ({
      lineId: l.id,
      categoryId: l.orderLine.mappedMenuItem.menuCategoryId,
      quantity: Number(l.routedQuantity),
      stationAvailableAt: l.addedAt.toISOString(),
    }));
}

async function getCompletedRows(establishmentId, { start, end }) {
  const lines = await prisma.stationTicketLine.findMany({
    where: {
      removedAt: null,
      orderLine: { mappedMenuItemId: { not: null } },
      stationTicket: { currentState: 'COMPLETED', completedAt: { gte: start, lt: end }, station: { establishmentId } },
    },
    include: { orderLine: { include: { mappedMenuItem: true } }, stationTicket: { select: { completedAt: true } } },
  });
  return lines.map((l) => ({
    lineId: l.id,
    categoryId: l.orderLine.mappedMenuItem.menuCategoryId,
    quantity: Number(l.routedQuantity),
    completedAt: l.stationTicket.completedAt.toISOString(),
  }));
}

async function getStaffingCoverageRows(establishmentId, { start, end }, timeZone) {
  const sessions = await prisma.workSession.findMany({
    where: { establishmentId, startedAt: { lt: end }, OR: [{ endedAt: null }, { endedAt: { gt: start } }] },
  });

  const rows = [];
  for (const session of sessions) {
    const segStart = session.startedAt > start ? session.startedAt : start;
    const segEndRaw = session.endedAt ?? new Date();
    const segEnd = segEndRaw < end ? segEndRaw : end;
    if (segEnd <= segStart) continue;

    for (const piece of splitIntoLocalHourSegments(segStart, segEnd, timeZone)) {
      rows.push({
        employeeId: session.employeeId,
        observedAt: piece.start.toISOString(),
        activeMinutes: (piece.end.getTime() - piece.start.getTime()) / 60000,
      });
    }
  }
  return rows;
}

/**
 * Reconstructs one non-overlapping timeline of waiting item units for
 * either the selected category or all categories combined. Zero-level
 * segments are retained so quiet time contributes to the time-weighted
 * hourly average.
 */
async function getQueueObservationRows(establishmentId, { start, end }, timeZone, categoryId = '') {
  const lines = await prisma.stationTicketLine.findMany({
    where: {
      addedAt: { lt: end },
      OR: [
        { removedAt: null, stationTicket: { firstAcceptedAt: null, cancelledAt: null } },
        { removedAt: { gt: start } },
        { stationTicket: { firstAcceptedAt: { gt: start } } },
        { stationTicket: { cancelledAt: { gt: start } } },
      ],
      stationTicket: { station: { establishmentId } },
    },
    include: { orderLine: { include: { mappedMenuItem: true } }, stationTicket: { select: { firstAcceptedAt: true, cancelledAt: true } } },
  });

  const deltas = [];
  for (const line of lines) {
    const lineCategoryId = line.orderLine.mappedMenuItem?.menuCategoryId;
    if (!lineCategoryId) continue;
    if (categoryId && lineCategoryId !== categoryId) continue;

    const quantity = Number(line.routedQuantity);
    if (!(quantity > 0)) continue;

    const exitCandidates = [line.removedAt, line.stationTicket.firstAcceptedAt, line.stationTicket.cancelledAt].filter(Boolean);
    const exitAt = exitCandidates.length > 0 ? new Date(Math.min(...exitCandidates.map((d) => d.getTime()))) : null;

    deltas.push({ at: line.addedAt, delta: quantity });
    if (exitAt) deltas.push({ at: exitAt, delta: -quantity });
  }

  const rows = [];
  for (const segment of sweepIntoHourClippedSegments(deltas, start, end, timeZone)) {
    rows.push({
      categoryId,
      observedAt: segment.start.toISOString(),
      observedMinutes: (segment.end.getTime() - segment.start.getTime()) / 60000,
      waitingItemUnits: Math.max(0, segment.level),
    });
  }

  return rows;
}

module.exports = { getIncomingRows, getCompletedRows, getStaffingCoverageRows, getQueueObservationRows };
