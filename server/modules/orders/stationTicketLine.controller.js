'use strict';

const stationTicketLineService = require('./stationTicketLine.service');

const stationTicketLineController = {
  async list(req, res, next) {
    try {
      const includeRemoved = req.query.includeRemoved === 'true';
      res.status(200).json(await stationTicketLineService.listStationTicketLines(req.establishment.id, req.params.stationTicketId, { includeRemoved }));
    } catch (err) {
      next(err);
    }
  },
  async get(req, res, next) {
    try {
      res.status(200).json(await stationTicketLineService.getStationTicketLine(req.establishment.id, req.params.stationTicketLineId));
    } catch (err) {
      next(err);
    }
  },
};

module.exports = stationTicketLineController;