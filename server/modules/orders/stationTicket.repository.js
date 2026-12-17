'use strict';

const prisma = require('../../config/prisma');

const ACTIVE_STATES = ['NEW', 'ACCEPTED'];

const stationTicketRepository = {
  findActiveForOrderAndStation(barOrderId, stationId, tx = prisma) {
    return tx.stationTicket.findFirst({ where: { barOrderId, stationId, currentState: { in: ACTIVE_STATES } } });
  },
  findById(id, tx = prisma) {
    return tx.stationTicket.findUnique({ where: { id } });
  },
  listForOrder(barOrderId, tx = prisma) {
    return tx.stationTicket.findMany({ where: { barOrderId } });
  },
  create(data, tx = prisma) {
    return tx.stationTicket.create({ data });
  },
  update(id, data, tx = prisma) {
    return tx.stationTicket.update({ where: { id }, data });
  },
};

Object.assign(stationTicketRepository, {
  /** The queue-read query: oldest stationAvailableAt first, ticket id as tie-breaker. */
  getQueue(stationId, tx = prisma) {
    return tx.stationTicket.findMany({
      where: { stationId, currentState: 'NEW' },
      orderBy: [{ stationAvailableAt: 'asc' }, { id: 'asc' }],
      include: {
        stationTicketLines: { where: { removedAt: null }, include: { orderLine: true } },
        barOrder: { include: { barTable: true } },
      },
    });
  },
  findActiveForTablet(stationId, tabletId, tx = prisma) {
    return tx.stationTicket.findFirst({
      where: {
        stationId,
        currentState: 'ACCEPTED',
        responsibilities: { some: { tabletId, endedAt: null } },
      },
      include: {
        stationTicketLines: { where: { removedAt: null }, include: { orderLine: true } },
        barOrder: { include: { barTable: true } },
        responsibilities: { where: { endedAt: null }, include: { employee: true } },
      },
    });
  },

  getHeadOfQueue(stationId, tx = prisma) {
    return tx.stationTicket.findFirst({
      where: { stationId, currentState: 'NEW' },
      orderBy: [{ stationAvailableAt: 'asc' }, { id: 'asc' }],
      include: { stationTicketLines: { where: { removedAt: null }, include: { orderLine: true } } },
    });
  },

  findByIdWithLines(id, tx = prisma) {
    return tx.stationTicket.findUnique({
      where: { id },
      include: { stationTicketLines: { where: { removedAt: null }, include: { orderLine: true } } },
    });
  },

  /**
   * Atomic compare-and-swap: succeeds only if the row still matches
   * (id, version, currentState in fromStates) at the moment of the
   * UPDATE. Returns the updated row on success, or null if nothing
   * matched (meaning someone else changed it first). This is what makes
   * acceptNext/complete/reopen/reassign safe under concurrency without
   * explicit row locking.
   */
  async casUpdate(id, { expectedVersion, fromStates }, data, tx = prisma) {
    const result = await tx.stationTicket.updateMany({
      where: { id, version: expectedVersion, currentState: { in: fromStates } },
      data: { ...data, version: { increment: 1 } },
    });
    if (result.count !== 1) return null;
    return stationTicketRepository.findByIdWithLines(id, tx);
  },
});

module.exports = stationTicketRepository;