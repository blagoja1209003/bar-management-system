'use strict';

const stationSetupService = require('./stationSetup.service');

const stationSetupController = {
  async get(req, res, next) {
    try {
      const result = await stationSetupService.getStationSetup(req.establishment.id, req.employee, req.tablet);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = stationSetupController;