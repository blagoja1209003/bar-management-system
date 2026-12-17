'use strict';

const barOrderRepository = require('./barOrder.repository');
const orderLineRepository = require('./orderLine.repository');
const { NotFoundError } = require('../../lib/errors');

function toPublicBarOrder(o) {
  return {
    id: o.id,
    establishmentId: o.establishmentId,
    barTableId: o.barTableId,
    sourceType: o.sourceType,
    externalOrderId: o.externalOrderId,
    businessDate: o.businessDate,
    sourceStatus: o.sourceStatus,
    preparationStatus: o.preparationStatus,
    sourceCreatedAt: o.sourceCreatedAt,
    receivedAt: o.receivedAt,
    completedAt: o.completedAt,
    sourceComment: o.sourceComment,
  };
}

const barOrderService = {
  async getOrder(establishmentId, barOrderId) {
    const order = await barOrderRepository.findById(barOrderId);
    if (!order || order.establishmentId !== establishmentId) throw new NotFoundError('ORDER_NOT_FOUND', 'No such order.');
    const lines = await orderLineRepository.listByBarOrder(barOrderId);
    return { ...toPublicBarOrder(order), lines: lines.map(toPublicOrderLine) };
  },

  async listOrders(establishmentId, { skip, take, businessDate, preparationStatus } = {}) {
    const [orders, total] = await Promise.all([
      barOrderRepository.list(establishmentId, { skip, take, businessDate, preparationStatus }),
      barOrderRepository.count(establishmentId, { businessDate, preparationStatus }),
    ]);
    return { orders: orders.map(toPublicBarOrder), total };
  },
};

function toPublicOrderLine(l) {
  return {
    id: l.id,
    barOrderId: l.barOrderId,
    externalLineId: l.externalLineId,
    sourceItemName: l.sourceItemName,
    quantity: l.quantity,
    modifiersJson: l.modifiersJson,
    preparationNotes: l.preparationNotes,
    sourceStatus: l.sourceStatus,
    isActive: l.isActive,
  };
}

module.exports = barOrderService;