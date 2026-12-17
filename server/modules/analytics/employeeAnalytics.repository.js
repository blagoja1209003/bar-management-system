'use strict';

const prisma = require('../../config/prisma');

/** Reuses the exact same raw-row shape the product analytics repository already builds. */
async function getCompletedRows(establishmentId, { fromDate, toDate }) {
  const { getCompletedProductRows } = require('./productAnalytics.repository');
  return getCompletedProductRows(establishmentId, { fromDate, toDate });
}

async function listActiveEmployees(establishmentId) {
  const employees = await prisma.employee.findMany({ where: { establishmentId, status: 'ACTIVE' }, orderBy: { displayName: 'asc' } });
  return employees.map((e) => ({ id: e.id, name: e.displayName }));
}

/** WorkSession rows, each clipped to [start, end), as { employeeId, employeeName, workedMinutes }. */
async function getWorkSessionRows(establishmentId, { start, end }) {
  const sessions = await prisma.workSession.findMany({
    where: { establishmentId, startedAt: { lt: end }, OR: [{ endedAt: null }, { endedAt: { gt: start } }] },
    include: { employee: true },
  });

  return sessions
    .map((s) => {
      const segStart = s.startedAt > start ? s.startedAt : start;
      const segEndRaw = s.endedAt ?? new Date();
      const segEnd = segEndRaw < end ? segEndRaw : end;
      const workedMinutes = Math.max(0, (segEnd.getTime() - segStart.getTime()) / 60000);
      return { employeeId: s.employeeId, employeeName: s.employee.displayName, workedMinutes };
    })
    .filter((r) => r.workedMinutes > 0);
}

/**
 * Reconstructs "queue observation" rows — segments of time where a
 * station had a specific default worker, broken at every point the
 * station's waiting-queue length changed AND every point that worker's
 * own active/inactive status changed. No such table is persisted; this
 * is a derivation from StationTicket timestamps, TicketResponsibility
 * intervals, and TabletStationAssignment intervals, per the "queue length
 * must be reconstructed... time-weighted, not snapshot-averaged"
 * requirement. Best-effort — validate against real shift data once
 * available.
 */
async function getQueueObservationRows(establishmentId, { start, end }) {
  const assignments = await prisma.tabletStationAssignment.findMany({
    where: { establishmentId, assignedAt: { lt: end }, OR: [{ endedAt: null }, { endedAt: { gt: start } }] },
    include: { station: true, defaultEmployee: true },
  });
  if (assignments.length === 0) return [];

  const stationIds = [...new Set(assignments.map((a) => a.stationId))];

  const tickets = await prisma.stationTicket.findMany({
    where: {
      stationId: { in: stationIds },
      stationAvailableAt: { lt: end },
      OR: [
        { firstAcceptedAt: null, cancelledAt: null },
        { firstAcceptedAt: { gt: start } },
        { cancelledAt: { gt: start } },
      ],
    },
    select: { stationId: true, stationAvailableAt: true, firstAcceptedAt: true, cancelledAt: true },
  });

  // Per-station step function of waiting-queue length: +1 when a ticket
  // becomes NEW, -1 when it leaves NEW (accepted or cancelled).
  const deltasByStation = new Map();
  for (const t of tickets) {
    if (!deltasByStation.has(t.stationId)) deltasByStation.set(t.stationId, []);
    const deltas = deltasByStation.get(t.stationId);
    deltas.push({ at: t.stationAvailableAt.getTime(), delta: 1 });
    const exitAt = t.firstAcceptedAt ?? t.cancelledAt;
    if (exitAt) deltas.push({ at: exitAt.getTime(), delta: -1 });
  }
  for (const deltas of deltasByStation.values()) deltas.sort((a, b) => a.at - b.at);

  function queueLengthAt(stationId, timeMs) {
    const deltas = deltasByStation.get(stationId) || [];
    let level = 0;
    for (const d of deltas) {
      if (d.at > timeMs) break;
      level += d.delta;
    }
    return Math.max(0, level);
  }

  function nextBreakpointAfter(stationId, timeMs) {
    const deltas = deltasByStation.get(stationId) || [];
    for (const d of deltas) {
      if (d.at > timeMs) return d.at;
    }
    return Infinity;
  }

  const responsibilities = await prisma.ticketResponsibility.findMany({
    where: { stationTicket: { stationId: { in: stationIds } }, startedAt: { lt: end }, OR: [{ endedAt: null }, { endedAt: { gt: start } }] },
    select: { employeeId: true, startedAt: true, endedAt: true, stationTicket: { select: { stationId: true } } },
  });
  const responsibilityIntervalsByKey = new Map();
  for (const r of responsibilities) {
    const key = `${r.employeeId}|${r.stationTicket.stationId}`;
    if (!responsibilityIntervalsByKey.has(key)) responsibilityIntervalsByKey.set(key, []);
    responsibilityIntervalsByKey.get(key).push({ start: r.startedAt.getTime(), end: r.endedAt ? r.endedAt.getTime() : Infinity });
  }

  function isActiveAt(employeeId, stationId, timeMs) {
    const intervals = responsibilityIntervalsByKey.get(`${employeeId}|${stationId}`) || [];
    return intervals.some((iv) => timeMs >= iv.start && timeMs < iv.end);
  }

  function nextResponsibilityBreakpoint(employeeId, stationId, timeMs) {
    const intervals = responsibilityIntervalsByKey.get(`${employeeId}|${stationId}`) || [];
    let next = Infinity;
    for (const iv of intervals) {
      if (iv.start > timeMs && iv.start < next) next = iv.start;
      if (iv.end > timeMs && iv.end < next) next = iv.end;
    }
    return next;
  }

  const observations = [];

  for (const assignment of assignments) {
    const aStart = Math.max(assignment.assignedAt.getTime(), start.getTime());
    const aEnd = Math.min(assignment.endedAt ? assignment.endedAt.getTime() : end.getTime(), end.getTime());
    if (aEnd <= aStart) continue;

    let cursor = aStart;
    while (cursor < aEnd) {
      const queueLength = queueLengthAt(assignment.stationId, cursor);
      const hasActiveTicket = isActiveAt(assignment.defaultEmployeeId, assignment.stationId, cursor);

      const nextQueueBreak = nextBreakpointAfter(assignment.stationId, cursor);
      const nextActiveBreak = nextResponsibilityBreakpoint(assignment.defaultEmployeeId, assignment.stationId, cursor);
      const segmentEnd = Math.min(aEnd, nextQueueBreak, nextActiveBreak);

      const observedMinutes = (segmentEnd - cursor) / 60000;
      if (observedMinutes > 0) {
        observations.push({
          employeeId: assignment.defaultEmployeeId,
          employeeName: assignment.defaultEmployee.displayName,
          stationId: assignment.stationId,
          stationName: assignment.station.name,
          observedAt: new Date(cursor).toISOString(),
          observedMinutes,
          waitingQueueLength: queueLength,
          hasActiveTicket,
        });
      }

      cursor = segmentEnd === cursor ? aEnd : segmentEnd; // guard against zero-length loops
    }
  }

  return observations;
}

module.exports = { getCompletedRows, listActiveEmployees, getWorkSessionRows, getQueueObservationRows };
