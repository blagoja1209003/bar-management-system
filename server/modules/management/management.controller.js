'use strict';

const liveViewService = require('./liveView.service');
const ticketHistoryService = require('./ticketHistory.service');
const { hub } = require('../../realtime/sse.hub');

const managementController = {
  async getLiveView(req, res, next) {
    try {
      res.status(200).json(await liveViewService.getLiveView(req.establishment));
    } catch (err) {
      next(err);
    }
  },

  subscribeLiveEvents(req, res, next) {
    try {
      hub.subscribeEstablishment(req.establishment.id, res);
    } catch (err) {
      next(err);
    }
  },

  async getTicketHistoryOptions(req, res, next) {
    try {
      res.status(200).json(await ticketHistoryService.getFilterOptions(req.establishment.id));
    } catch (err) {
      next(err);
    }
  },

  async getTicketHistory(req, res, next) {
    try {
      res.status(200).json(await ticketHistoryService.getCompletedTicketHistory(req.establishment, req.validatedQuery));
    } catch (err) {
      next(err);
    }
  },
};

module.exports = managementController;