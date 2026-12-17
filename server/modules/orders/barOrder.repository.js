'use strict';

const prisma = require('../../config/prisma');

const barOrderRepository = {
  findById(id, tx = prisma) {
    return tx.barOrder.findUnique({ where: { id } });
  },
  findByExternalOrderId(establishmentId, sourceType, externalOrderId, tx = prisma) {
    return tx.barOrder.findUnique({
      where: { establishmentId_sourceType_externalOrderId: { establishmentId, sourceType, externalOrderId } },
    });
  },
  create(data, tx = prisma) {
    return tx.barOrder.create({ data });
  },
  update(id, data, tx = prisma) {
    return tx.barOrder.update({ where: { id }, data });
  },
  list(establishmentId, { skip = 0, take = 50, businessDate, preparationStatus } = {}, tx = prisma) {
    return tx.barOrder.findMany({
      where: {
        establishmentId,
        ...(businessDate ? { businessDate } : {}),
        ...(preparationStatus ? { preparationStatus } : {}),
      },
      orderBy: { sourceCreatedAt: 'desc' },
      skip,
      take,
    });
  },
  count(establishmentId, { businessDate, preparationStatus } = {}, tx = prisma) {
    return tx.barOrder.count({
      where: { establishmentId, ...(businessDate ? { businessDate } : {}), ...(preparationStatus ? { preparationStatus } : {}) },
    });
  },
};

module.exports = barOrderRepository;