'use strict';

const prisma = require('../../config/prisma');
const reviewRepository = require('./review.repository');
const orderLineRepository = require('../orders/orderLine.repository');
const ids = require('../../lib/ids');
const { NotFoundError } = require('../../lib/errors');

function toPublicReview(review) {
  return {
    id: review.id,
    barOrderId: review.barOrderId,
    everythingGood: review.everythingGood,
    submittedAt: review.submittedAt,
    issues: (review.issues || []).map((i) => ({
      externalItemId: i.externalItemId,
      orderLineId: i.orderLineId,
      issueTypes: i.issueTypes,
      comment: i.comment,
    })),
  };
}

const reviewService = {
  async receiveReview(establishment, payload, correlationId) {
    const idempotencyKey = `review-order-${payload.order_id}-${payload.submitted_at.toISOString()}`;

    const existing = await reviewRepository.findByIdempotencyKey(idempotencyKey);
    if (existing) {
      const full = await reviewRepository.findById(existing.id);
      return { replayed: true, review: toPublicReview(full) };
    }

    // "POS" is the sourceType used for orders arriving through the POS
    // adapter (see modules/pos) — reviews reference the same order by its
    // external id, so they're looked up against the same sourceType.
    const barOrder = await reviewRepository.findByEstablishmentAndExternalOrderId(
      establishment.id, 'POS', String(payload.order_id),
    );
    if (!barOrder) {
      throw new NotFoundError('ORDER_NOT_FOUND', `No order found with id ${payload.order_id}.`);
    }

    const review = await prisma.$transaction(async (tx) => {
      const created = await reviewRepository.create(
        {
          establishmentId: establishment.id,
          barOrderId: barOrder.id,
          everythingGood: payload.everything_good,
          submittedAt: payload.submitted_at,
          idempotencyKey,
          correlationId,
        },
        tx,
      );

      for (const issue of payload.issues) {
        const orderLine = await orderLineRepository.findByExternalLineId(barOrder.id, issue.order_item_id, tx)
          ?? await tx.orderLine.findFirst({ where: { barOrderId: barOrder.id, externalItemId: issue.order_item_id } });

        await reviewRepository.createIssue(
          {
            reviewId: created.id,
            orderLineId: orderLine ? orderLine.id : null,
            externalItemId: issue.order_item_id,
            issueTypes: issue.issue_types,
            comment: issue.comment ?? null,
          },
          tx,
        );
      }

      return reviewRepository.findById(created.id, tx);
    });

    return { replayed: false, review: toPublicReview(review) };
  },

  async listReviews(establishmentId, { skip, take } = {}) {
    const reviews = await reviewRepository.list(establishmentId, { skip, take });
    return { reviews: reviews.map(toPublicReview) };
  },

  async getReview(establishmentId, reviewId) {
    const review = await reviewRepository.findById(reviewId);
    if (!review || review.establishmentId !== establishmentId) {
      throw new NotFoundError('REVIEW_NOT_FOUND', 'No such review.');
    }
    return toPublicReview(review);
  },
};

module.exports = reviewService;