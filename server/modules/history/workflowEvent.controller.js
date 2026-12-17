'use strict';

const workflowEventService = require('./workflowEvent.service');

function pagination(req) {
  return { skip: Number(req.query.skip) || 0, take: Math.min(Number(req.query.take) || 100, 200) };
}

const workflowEventController = {
  async listForTicket(req, res, next) {
    try {
      res.status(200).json(
        await workflowEventService.listWorkflowEventsForTicket(req.establishment.id, req.params.stationTicketId, pagination(req)),
      );
    } catch (err) {
      next(err);
    }
  },

  async listByTablet(req, res, next) {
    try {
      const since = req.query.since ? new Date(req.query.since) : undefined;
      res.status(200).json(
        await workflowEventService.listWorkflowEventsByTablet(req.establishment.id, req.params.tabletId, { ...pagination(req), since }),
      );
    } catch (err) {
      next(err);
    }
  },

  async get(req, res, next) {
    try {
      res.status(200).json(await workflowEventService.getWorkflowEvent(req.establishment.id, req.params.workflowEventId));
    } catch (err) {
      next(err);
    }
  },
};

module.exports = workflowEventController;