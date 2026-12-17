'use strict';

const paymentService = require('./payment.service');

const paymentController = {
  async confirm(req, res, next) {
    try {
      const result = await paymentService.confirmPayment(req.establishment, req.body, null, req.correlationId);
      res.status(result.replayed ? 200 : 201).json(result);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = paymentController;