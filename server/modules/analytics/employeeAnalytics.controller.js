'use strict';

const service = require('./employeeAnalytics.service');

const employeeAnalyticsController = {
  async dashboard(req, res, next) {
    try { res.status(200).json(await service.getDashboard(req.establishment, req.validatedQuery)); }
    catch (err) { next(err); }
  },
  async speedThroughput(req, res, next) {
    try { res.status(200).json(await service.getSpeedThroughput(req.establishment, req.validatedQuery)); }
    catch (err) { next(err); }
  },
  async inactivityQueue(req, res, next) {
    try { res.status(200).json(await service.getInactivityQueue(req.establishment, req.validatedQuery)); }
    catch (err) { next(err); }
  },
  async ticketTimeDistribution(req, res, next) {
    try { res.status(200).json(await service.getTicketTimeDistribution(req.establishment, req.validatedQuery)); }
    catch (err) { next(err); }
  },
  async completionTimeTrend(req, res, next) {
    try { res.status(200).json(await service.getCompletionTimeTrend(req.establishment, req.validatedQuery)); }
    catch (err) { next(err); }
  },
};

module.exports = employeeAnalyticsController;