'use strict';

const inputEventService = require('./inputEvent.service');

const inputEventController = {
  async receive(req, res, next) {
    try {
      const result = await inputEventService.receiveInputEvent(req.establishment.id, req.establishment, req.body, req.correlationId);
      const status = result.replayed ? 200 : result.unroutedLines?.length ? 202 : 201;
      res.status(status).json(result);
    } catch (err) {
      next(err);
    }
  },

  async get(req, res, next) {
    try {
      res.status(200).json(await inputEventService.getInputEvent(req.establishment.id, req.params.inputEventId));
    } catch (err) {
      next(err);
    }
  },

  async list(req, res, next) {
    try {
      const skip = Number(req.query.skip) || 0;
      const take = Math.min(Number(req.query.take) || 50, 100);
      const result = await inputEventService.listInputEvents(req.establishment.id, {
        skip,
        take,
        processingStatus: req.query.processingStatus,
      });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = inputEventController;