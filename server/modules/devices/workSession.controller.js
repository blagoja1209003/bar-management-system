'use strict';

const workSessionService = require('./workSession.service');

const workSessionController = {
  async start(req, res, next) {
    try {
      const session = await workSessionService.startWorkSession(
        req.employee.id,
        req.establishment.id,
        req.body.tabletId,
        req.body.identityMethod,
        req.correlationId,
      );
      res.status(201).json(session);
    } catch (err) {
      next(err);
    }
  },

  async getCurrent(req, res, next) {
    try {
      const session = await workSessionService.getCurrentSession(req.establishment.id, req.employee.id);
      res.status(200).json(session);
    } catch (err) {
      next(err);
    }
  },

  async end(req, res, next) {
    try {
      const session = await workSessionService.endWorkSession(
        req.establishment.id,
        req.employee.id,
        req.params.workSessionId,
        req.body.tabletId,
        req.body.reason,
        req.correlationId,
      );
      res.status(200).json(session);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = workSessionController;