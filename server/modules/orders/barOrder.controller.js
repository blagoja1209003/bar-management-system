'use strict';

const barOrderService = require('./barOrder.service');
const orderLineService = require('./orderLine.service');

const barOrderController = {
  async get(req, res, next) {
    try {
      res.status(200).json(await barOrderService.getOrder(req.establishment.id, req.params.barOrderId));
    } catch (err) {
      next(err);
    }
  },

  async list(req, res, next) {
    try {
      const skip = Number(req.query.skip) || 0;
      const take = Math.min(Number(req.query.take) || 50, 100);
      const result = await barOrderService.listOrders(req.establishment.id, {
        skip,
        take,
        businessDate: req.query.businessDate ? new Date(req.query.businessDate) : undefined,
        preparationStatus: req.query.preparationStatus,
      });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async listLines(req, res, next) {
    try {
      res.status(200).json(await orderLineService.listOrderLines(req.establishment.id, req.params.barOrderId));
    } catch (err) {
      next(err);
    }
  },
};

module.exports = barOrderController;