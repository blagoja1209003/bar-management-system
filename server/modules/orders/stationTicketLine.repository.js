'use strict';

const prisma = require('../../config/prisma');

const stationTicketLineRepository = {
  findActiveByOrderLine(orderLineId, tx = prisma) {
    return tx.stationTicketLine.findFirst({ where: { orderLineId, removedAt: null } });
  },
  listActiveForTicket(stationTicketId, tx = prisma) {
    return tx.stationTicketLine.findMany({ where: { stationTicketId, removedAt: null } });
  },
  create(data, tx = prisma) {
    return tx.stationTicketLine.create({ data });
  },
  remove(id, removalReason, tx = prisma) {
    return tx.stationTicketLine.update({ where: { id }, data: { removedAt: new Date(), removalReason } });
  },
};

Object.assign(stationTicketLineRepository, {
  findById(id, tx = prisma) {
    return tx.stationTicketLine.findUnique({ where: { id }, include: { orderLine: true, routingRule: true } });
  },
  listForTicket(stationTicketId, { includeRemoved = false } = {}, tx = prisma) {
    return tx.stationTicketLine.findMany({
      where: { stationTicketId, ...(includeRemoved ? {} : { removedAt: null }) },
      include: { orderLine: true, routingRule: true },
      orderBy: { addedAt: 'asc' },
    });
  },
});

module.exports = stationTicketLineRepository;