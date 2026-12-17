'use strict';

const reviewService = require('./review.service');

const reviewController = {
  async receive(req, res, next) {
    try {
      const result = await reviewService.receiveReview(req.establishment, req.body, req.correlationId);
      res.status(result.replayed ? 200 : 201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async list(req, res, next) {
    try {
      const skip = Number(req.validatedQuery?.skip) || 0;
      const take = Math.min(Number(req.validatedQuery?.take) || 50, 100);
      res.status(200).json(await reviewService.listReviews(req.establishment.id, { skip, take }));
    } catch (err) {
      next(err);
    }
  },

  async get(req, res, next) {
    try {
      res.status(200).json(await reviewService.getReview(req.establishment.id, req.params.reviewId));
    } catch (err) {
      next(err);
    }
  },
};

module.exports = reviewController;