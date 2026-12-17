'use strict';

const posAdapterService = require('./posAdapter.service');

const posAdapterController = {
  async receiveOrder(req, res, next) {
    try {
      const result = await posAdapterService.receivePosOrder(req.establishment, req.body, req.correlationId);
      const status = result.replayed ? 200 : result.unroutedLines?.length ? 202 : 201;
      res.status(status).json(result);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = posAdapterController;