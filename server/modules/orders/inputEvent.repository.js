'use strict';

const prisma = require('../../config/prisma');

const inputEventRepository = {
  findByIdempotencyKey(establishmentId, sourceType, idempotencyKey, tx = prisma) {
    return tx.inputEvent.findUnique({
      where: { establishmentId_sourceType_idempotencyKey: { establishmentId, sourceType, idempotencyKey } },
    });
  },
  findById(id, tx = prisma) {
    return tx.inputEvent.findUnique({ where: { id } });
  },
  create(data, tx = prisma) {
    return tx.inputEvent.create({ data });
  },
  markProcessed(id, barOrderId, tx = prisma) {
    return tx.inputEvent.update({ where: { id }, data: { processingStatus: 'PROCESSED', processedAt: new Date(), barOrderId } });
  },
  list(establishmentId, { skip = 0, take = 50, processingStatus } = {}, tx = prisma) {
    return tx.inputEvent.findMany({
      where: { establishmentId, ...(processingStatus ? { processingStatus } : {}) },
      orderBy: { receivedAt: 'desc' },
      skip,
      take,
    });
  },
};

// Marking FAILED runs in its OWN transaction, deliberately outside the
// caller's — if the main transaction rolled back, the InputEvent insert
// rolled back with it, so this write has to happen separately to survive.
async function markFailed(id, failureCode, failureReason) {
  return prisma.inputEvent.update({
    where: { id },
    data: { processingStatus: 'FAILED', processedAt: new Date(), failureCode, failureReason },
  });
}

module.exports = { ...inputEventRepository, markFailed };