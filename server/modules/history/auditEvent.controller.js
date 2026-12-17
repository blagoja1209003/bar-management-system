'use strict';

const auditEventService = require('./auditEvent.service');

const auditEventController = {
  async list(req, res, next) {
    try {
      const skip = Number(req.query.skip) || 0;
      const take = Math.min(Number(req.query.take) || 50, 200);
      const filters = {
        action: req.query.action,
        affectedEntityType: req.query.affectedEntityType,
        affectedEntityId: req.query.affectedEntityId,
        actorEmployeeId: req.query.actorEmployeeId,
      };
      res.status(200).json(await auditEventService.listAuditEvents(req.establishment.id, filters, { skip, take }));
    } catch (err) {
      next(err);
    }
  },

  async get(req, res, next) {
    try {
      res.status(200).json(await auditEventService.getAuditEvent(req.establishment.id, req.params.auditEventId));
    } catch (err) {
      next(err);
    }
  },
};

module.exports = auditEventController;