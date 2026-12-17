'use strict';

const ticketService = require('./ticket.service');

const ticketController = {
  async getQueue(req, res, next) {
    try {
      res.status(200).json(await ticketService.getStationQueue(req.establishment.id, req.params.stationId, req.tablet));
    } catch (err) {
      next(err);
    }
  },

  async getNextPreview(req, res, next) {
    try {
      res.status(200).json(await ticketService.getNextPreview(req.establishment.id, req.params.stationId));
    } catch (err) {
      next(err);
    }
  },

  async getTicket(req, res, next) {
    try {
      res.status(200).json(await ticketService.getTicket(req.establishment.id, req.params.stationTicketId));
    } catch (err) {
      next(err);
    }
  },

  async acceptNext(req, res, next) {
    try {
      const result = await ticketService.acceptNext(
        req.establishment.id,
        req.params.stationId,
        {
          expectedTicketId: req.body.expectedTicketId,
          expectedVersion: req.body.expectedVersion,
          actingEmployeeId: req.body.actingEmployeeId,
          tabletId: req.tablet.id
        },
        req.correlationId,
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async acceptSpecific(req, res, next) {
    try {
      const result = await ticketService.acceptSpecific(
        req.establishment.id,
        req.params.stationId,
        req.params.stationTicketId,
        { expectedVersion: req.body.expectedVersion, actingEmployeeId: req.employee.id, tabletId: req.tabletId },
        req.correlationId,
      );
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async complete(req, res, next) {
    try {
      await ticketService.completeTicket(
        req.establishment.id,
        req.params.stationTicketId,
        { expectedVersion: req.body.expectedVersion, expectedResponsibleEmployeeId: req.body.expectedResponsibleEmployeeId, tabletId: req.tablet.id },
        req.correlationId,
      );
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },

  async reopen(req, res, next) {
    try {
      const ticket = await ticketService.reopenTicket(
        req.establishment.id,
        req.params.stationTicketId,
        { expectedVersion: req.body.expectedVersion, reason: req.body.reason, actingAdminId: req.employee.id },
        req.correlationId,
      );
      res.status(200).json(ticket);
    } catch (err) {
      next(err);
    }
  },

  async reassign(req, res, next) {
    try {
      const ticket = await ticketService.reassignTicket(
        req.establishment.id,
        req.params.stationTicketId,
        { newEmployeeId: req.body.newEmployeeId, reason: req.body.reason, actingAdminId: req.employee.id },
        req.correlationId,
      );
      res.status(200).json(ticket);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = ticketController;