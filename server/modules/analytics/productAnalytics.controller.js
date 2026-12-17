'use strict';

const service = require('./productAnalytics.service');

const productAnalyticsController = {
  async ranking(req, res, next) {
    try { res.status(200).json(await service.getRanking(req.establishment, req.validatedQuery )); }
    catch (err) { next(err); }
  },
  async salesTrends(req, res, next) {
    try { res.status(200).json(await service.getSalesTrends(req.establishment, req.validatedQuery )); }
    catch (err) { next(err); }
  },
  async timeHeatmap(req, res, next) {
    try { res.status(200).json(await service.getTimeHeatmap(req.establishment, req.validatedQuery )); }
    catch (err) { next(err); }
  },
  async ticketTimeDeviation(req, res, next) {
    try { res.status(200).json(await service.getTicketTimeDeviation(req.establishment, req.validatedQuery )); }
    catch (err) { next(err); }
  },
  async volumeSpeedMatrix(req, res, next) {
    try { res.status(200).json(await service.getVolumeSpeedMatrix(req.establishment, req.validatedQuery )); }
    catch (err) { next(err); }
  },
  async pareto(req, res, next) {
    try { res.status(200).json(await service.getPareto(req.establishment, req.validatedQuery )); }
    catch (err) { next(err); }
  },
};

module.exports = productAnalyticsController;