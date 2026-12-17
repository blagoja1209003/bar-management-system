'use strict';

const ids = require('../../lib/ids');
const prisma = require('../../config/prisma');

const workflowEventRepository = {
  create(tx, data) {
    return tx.workflowEvent.create({ data: { idempotencyKey: ids.uuid(), ...data } });
  },
};

Object.assign(workflowEventRepository, {
  findById(id, tx = prisma) {
    return tx.workflowEvent.findUnique({ where: { id } });
  },
  listForTicket(stationTicketId, { skip = 0, take = 100 } = {}, tx = prisma) {
    return tx.workflowEvent.findMany({
      where: { stationTicketId },
      orderBy: { occurredAt: 'asc' },
      skip,
      take,
    });
  },
  /** Device-to-order recovery: everything a given tablet touched, most recent first. Backed by the (tabletId, occurredAt) index. */
  listByTablet(tabletId, { skip = 0, take = 50, since } = {}, tx = prisma) {
    return tx.workflowEvent.findMany({
      where: { tabletId, ...(since ? { occurredAt: { gte: since } } : {}) },
      orderBy: { occurredAt: 'desc' },
      skip,
      take,
    });
  },
});


module.exports = workflowEventRepository;