'use strict';

const orderLineRepository = require('./orderLine.repository');
const barOrderRepository = require('./barOrder.repository');
const { NotFoundError } = require('../../lib/errors');

function toPublicOrderLine(l) {
  return {
    id: l.id,
    barOrderId: l.barOrderId,
    mappedMenuItemId: l.mappedMenuItemId,
    externalLineId: l.externalLineId,
    sourceItemName: l.sourceItemName,
    quantity: l.quantity,
    modifiersJson: l.modifiersJson,
    preparationNotes: l.preparationNotes,
    sourceStatus: l.sourceStatus,
    isActive: l.isActive,
    version: l.version,
  };
}

const orderLineService = {
  async getOrderLine(establishmentId, orderLineId) {
    const line = await orderLineRepository.findById(orderLineId);
    if (!line) throw new NotFoundError('ORDER_LINE_NOT_FOUND', 'No such order line.');
    const barOrder = await barOrderRepository.findById(line.barOrderId);
    if (!barOrder || barOrder.establishmentId !== establishmentId) throw new NotFoundError('ORDER_LINE_NOT_FOUND', 'No such order line.');
    return toPublicOrderLine(line);
  },

  async listOrderLines(establishmentId, barOrderId) {
    const barOrder = await barOrderRepository.findById(barOrderId);
    if (!barOrder || barOrder.establishmentId !== establishmentId) throw new NotFoundError('ORDER_NOT_FOUND', 'No such order.');
    const lines = await orderLineRepository.listByBarOrder(barOrderId);
    return { lines: lines.map(toPublicOrderLine) };
  },
};

module.exports = orderLineService;