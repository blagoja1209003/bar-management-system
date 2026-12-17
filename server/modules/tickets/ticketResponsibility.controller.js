'use strict';

const ticketResponsibilityService = require('./ticketResponsibility.service');

const ticketResponsibilityController = {
  async list(req, res, next) {
    try {
      res.status(200).json(await ticketResponsibilityService.listTicketResponsibilities(req.establishment.id, req.params.stationTicketId));
    } catch (err) {
      next(err);
    }
  },
  async get(req, res, next) {
    try {
      res.status(200).json(await ticketResponsibilityService.getTicketResponsibility(req.establishment.id, req.params.ticketResponsibilityId));
    } catch (err) {
      next(err);
    }
  },
};

module.exports = ticketResponsibilityController;