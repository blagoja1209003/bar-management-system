'use strict';

const prisma = require('../../config/prisma');

const reviewRepository = {
  findByIdempotencyKey(key, tx = prisma) {
    return tx.review.findUnique({ where: { idempotencyKey: key } });
  },
  create(data, tx = prisma) {
    return tx.review.create({ data });
  },
  createIssue(data, tx = prisma) {
    return tx.reviewIssue.create({ data });
  },
  findByEstablishmentAndExternalOrderId(establishmentId, sourceType, externalOrderId, tx = prisma) {
    return tx.barOrder.findUnique({
      where: { establishmentId_sourceType_externalOrderId: { establishmentId, sourceType, externalOrderId } },
    });
  },
  list(establishmentId, { skip = 0, take = 50 } = {}, tx = prisma) {
    return tx.review.findMany({
      where: { establishmentId },
      orderBy: { submittedAt: 'desc' },
      skip,
      take,
      include: { issues: true },
    });
  },
  findById(id, tx = prisma) {
    return tx.review.findUnique({ where: { id }, include: { issues: true } });
  },
};

module.exports = reviewRepository;