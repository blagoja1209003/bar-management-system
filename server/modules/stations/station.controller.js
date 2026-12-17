'use strict';

const stationService = require('./station.service');

const stationController = {
  async create(req, res, next) {
    try {
      const station = await stationService.createStation(req.employee.id, req.establishment.id, req.body);
      res.status(201).json(station);
    } catch (err) {
      next(err);
    }
  },
  async get(req, res, next) {
    try {
      const station = await stationService.getStation(req.establishment.id, req.params.stationId);
      res.status(200).json(station);
    } catch (err) {
      next(err);
    }
  },
  async list(req, res, next) {
    try {
      const activeOnly = req.query.activeOnly === 'true';
      const result = await stationService.listStations(req.establishment.id, { activeOnly });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },
  async update(req, res, next) {
    try {
      const station = await stationService.updateStation(req.employee.id, req.establishment.id, req.params.stationId, req.body);
      res.status(200).json(station);
    } catch (err) {
      next(err);
    }
  },
  async deactivate(req, res, next) {
    try {
      const station = await stationService.deactivateStation(
        req.employee.id,
        req.establishment.id,
        req.params.stationId,
        req.body.reason,
      );
      res.status(200).json(station);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = stationController;