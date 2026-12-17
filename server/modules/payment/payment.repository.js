'use strict';

const prisma = require('../../config/prisma');

const paymentRepository = {
  findOrderByExternalId(establishmentId, sourceType, externalOrderId, tx = prisma) {
    return tx.barOrder.findUnique({
      where: { establishmentId_sourceType_externalOrderId: { establishmentId, sourceType, externalOrderId } },
    });
  },
  markPaid(barOrderId, paidAt, tx = prisma) {
    return tx.barOrder.update({ where: { id: barOrderId }, data: { paymentStatus: 'PAID', paidAt } });
  },
};

module.exports = paymentRepository;