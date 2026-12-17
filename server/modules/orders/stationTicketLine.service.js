'use strict';

const stationTicketLineRepository = require('./stationTicketLine.repository');
const stationTicketRepository = require('./stationTicket.repository');
const { NotFoundError } = require('../../lib/errors');

function toPublicStationTicketLine(l) {
  return {
    id: l.id,
    stationTicketId: l.stationTicketId,
    orderLineId: l.orderLineId,
    routingRuleId: l.routingRuleId,
    routedQuantity: l.routedQuantity,
    addedAt: l.addedAt,
    removedAt: l.removedAt,
    removalReason: l.removalReason,
    sourceItemName: l.orderLine?.sourceItemName,
    modifiersJson: l.orderLine?.modifiersJson,
    preparationNotes: l.orderLine?.preparationNotes,
  };
}

const stationTicketLineService = {
  async listStationTicketLines(establishmentId, stationTicketId, { includeRemoved } = {}) {
    const ticket = await stationTicketRepository.findById(stationTicketId);
    if (!ticket) throw new NotFoundError('TICKET_NOT_FOUND', 'No such station ticket.');
    const lines = await stationTicketLineRepository.listForTicket(stationTicketId, { includeRemoved });
    return { lines: lines.map(toPublicStationTicketLine) };
  },

  async getStationTicketLine(establishmentId, stationTicketLineId) {
    const line = await stationTicketLineRepository.findById(stationTicketLineId);
    if (!line) throw new NotFoundError('STATION_TICKET_LINE_NOT_FOUND', 'No such station ticket line.');
    return toPublicStationTicketLine(line);
  },
};

module.exports = stationTicketLineService;