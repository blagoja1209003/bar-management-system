'use strict';

const prisma = require('../../config/prisma');

const orderLineRepository = {
  findById(id, tx = prisma) {
    return tx.orderLine.findUnique({ where: { id } });
  },
  findByExternalLineId(barOrderId, externalLineId, tx = prisma) {
    return tx.orderLine.findUnique({ where: { barOrderId_externalLineId: { barOrderId, externalLineId } } });
  },
  create(data, tx = prisma) {
    return tx.orderLine.create({ data });
  },
  update(id, data, tx = prisma) {
    return tx.orderLine.update({ where: { id }, data });
  },
  listByBarOrder(barOrderId, tx = prisma) {
    return tx.orderLine.findMany({ where: { barOrderId }, orderBy: { createdAt: 'asc' } });
  },
};

module.exports = orderLineRepository;