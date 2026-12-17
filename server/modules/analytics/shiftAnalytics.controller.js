'use strict';

const service = require('./shiftAnalytics.service');

const shiftAnalyticsController = {
  async workloadHeatmap(req, res, next) {
    try { res.status(200).json(await service.getWorkloadHeatmap(req.establishment, req.validatedQuery)); }
    catch (err) { next(err); }
  },
  async staffingWorkload(req, res, next) {
    try { res.status(200).json(await service.getStaffingWorkload(req.establishment, req.validatedQuery)); }
    catch (err) { next(err); }
  },
  async pileUp(req, res, next) {
    try { res.status(200).json(await service.getPileUp(req.establishment, req.validatedQuery)); }
    catch (err) { next(err); }
  },
  async dayOfWeek(req, res, next) {
    try { res.status(200).json(await service.getDayOfWeek(req.establishment, req.validatedQuery)); }
    catch (err) { next(err); }
  },
};

module.exports = shiftAnalyticsController;