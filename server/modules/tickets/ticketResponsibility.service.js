'use strict';

const ticketResponsibilityRepository = require('./ticketResponsibility.repository');
const stationTicketRepository = require('../orders/stationTicket.repository');
const { NotFoundError } = require('../../lib/errors');

function toPublicResponsibility(r) {
  return {
    id: r.id,
    stationTicketId: r.stationTicketId,
    employeeId: r.employeeId,
    workSessionId: r.workSessionId,
    tabletId: r.tabletId,
    assignedByEmployeeId: r.assignedByEmployeeId,
    assignmentType: r.assignmentType,
    identityMethod: r.identityMethod,
    reason: r.reason,
    startedAt: r.startedAt,
    endedAt: r.endedAt,
  };
}

const ticketResponsibilityService = {
  /** The full ownership history for a ticket — every acceptance and reassignment, in order. */
  async listTicketResponsibilities(establishmentId, stationTicketId) {
    const ticket = await stationTicketRepository.findById(stationTicketId);
    if (!ticket) throw new NotFoundError('TICKET_NOT_FOUND', 'No such station ticket.');
    const responsibilities = await ticketResponsibilityRepository.listForTicket(stationTicketId);
    return { responsibilities: responsibilities.map(toPublicResponsibility) };
  },

  async getTicketResponsibility(establishmentId, ticketResponsibilityId) {
    const responsibility = await ticketResponsibilityRepository.findById(ticketResponsibilityId);
    if (!responsibility) throw new NotFoundError('TICKET_RESPONSIBILITY_NOT_FOUND', 'No such responsibility record.');
    return toPublicResponsibility(responsibility);
  },
};

module.exports = ticketResponsibilityService;