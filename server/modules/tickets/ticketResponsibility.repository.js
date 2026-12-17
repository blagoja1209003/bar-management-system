'use strict';

const prisma = require('../../config/prisma');

const ticketResponsibilityRepository = {
  findOpenForTicket(stationTicketId, tx = prisma) {
    return tx.ticketResponsibility.findFirst({ where: { stationTicketId, endedAt: null } });
  },
  findById(id, tx = prisma) {
    return tx.ticketResponsibility.findUnique({ where: { id } });
  },
  create(data, tx = prisma) {
    return tx.ticketResponsibility.create({ data });
  },
  close(id, endWorkflowEventId, tx = prisma) {
    return tx.ticketResponsibility.update({ where: { id }, data: { endedAt: new Date(), endWorkflowEventId } });
  },
};

Object.assign(ticketResponsibilityRepository, {
  listForTicket(stationTicketId, tx = prisma) {
    return tx.ticketResponsibility.findMany({
      where: { stationTicketId },
      orderBy: { startedAt: 'asc' },
    });
  },
  findMostRecentForTicket(stationTicketId, tx = prisma) {
    return tx.ticketResponsibility.findFirst({
      where: { stationTicketId },
      orderBy: { startedAt: 'desc' },
    });
  },

  reopen(id, tx = prisma) {
    return tx.ticketResponsibility.update({
      where: { id },
      data: { endedAt: null, endWorkflowEventId: null },
    });
  },
});

module.exports = ticketResponsibilityRepository;