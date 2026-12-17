'use strict';

const paymentRepository = require('./payment.repository');
const auditEventRepository = require('../events/auditEvent.repository');
const prisma = require('../../config/prisma');
const { NotFoundError } = require('../../lib/errors');

function toPublicPaymentResult(barOrder) {
  return {
    barOrderId: barOrder.id,
    externalOrderId: barOrder.externalOrderId,
    paymentStatus: barOrder.paymentStatus,
    paidAt: barOrder.paidAt,
  };
}

const paymentService = {
  async confirmPayment(establishment, payload, actorEmployeeId, correlationId) {
    const externalOrderId = String(payload.broj_na_naracka);

    const barOrder = await paymentRepository.findOrderByExternalId(establishment.id, 'POS', externalOrderId);
    if (!barOrder) {
      throw new NotFoundError('ORDER_NOT_FOUND', `No order found with id ${payload.broj_na_naracka}.`);
    }

    // Idempotent by design rather than by a stored key: a repeated
    // confirmation for an already-PAID order is treated as a successful
    // replay (same as any other confirm), not an error — payment
    // confirmations don't need to match byte-for-byte to be "the same
    // event" the way order/review submissions do.
    if (barOrder.paymentStatus === 'PAID') {
      return { replayed: true, payment: toPublicPaymentResult(barOrder) };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await paymentRepository.markPaid(barOrder.id, payload.paid_at, tx);

      await auditEventRepository.record(tx, {
        establishmentId: establishment.id,
        actorEmployeeId: actorEmployeeId ?? null,
        action: 'ORDER_PAYMENT_CONFIRMED',
        affectedEntityType: 'BarOrder',
        affectedEntityId: barOrder.id,
        newValuesJson: { paidAt: payload.paid_at },
      });

      return result;
    });

    return { replayed: false, payment: toPublicPaymentResult(updated) };
  },
};

module.exports = paymentService;