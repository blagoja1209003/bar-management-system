'use strict';

const tabletStationAssignmentService = require('./tabletStationAssignment.service');

const tabletStationAssignmentController = {
  async assign(req, res, next) {
    try {
      const assignment = await tabletStationAssignmentService.assignTabletToStation(
        req.establishment.id,
        req.employee.id,
        { ...req.body, tabletId: req.tablet.id },
        req.correlationId,
      );
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },

  async getActiveForTablet(req, res, next) {
    try {
      const assignment = await tabletStationAssignmentService.getActiveForTablet(req.establishment.id, req.params.tabletId);
      res.status(200).json(assignment);
    } catch (err) {
      next(err);
    }
  },

  async end(req, res, next) {
    try {
      const assignment = await tabletStationAssignmentService.endAssignment(
        req.establishment.id,
        req.employee.id,
        req.params.assignmentId,
        req.body.reason,
      );
      res.status(200).json(assignment);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = tabletStationAssignmentController;