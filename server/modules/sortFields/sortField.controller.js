'use strict';

const sortFieldService = require('./sortField.service');
const { hub } = require('../../realtime/sse.hub');

const sortFieldController = {
  async create(req, res, next) {
    try { res.status(201).json(await sortFieldService.create(req.employee.id, req.establishment.id, req.body)); }
    catch (err) { next(err); }
  },
  async list(req, res, next) {
    try { res.status(200).json(await sortFieldService.list(req.establishment.id, { activeOnly: req.validatedQuery?.activeOnly === 'true' })); }
    catch (err) { next(err); }
  },
  async update(req, res, next) {
    try { res.status(200).json(await sortFieldService.update(req.employee.id, req.establishment.id, req.params.sortFieldId, req.body)); }
    catch (err) { next(err); }
  },
  async deactivate(req, res, next) {
    try { res.status(200).json(await sortFieldService.deactivate(req.employee.id, req.establishment.id, req.params.sortFieldId, req.body.reason)); }
    catch (err) { next(err); }
  },
  async status(req, res, next) {
    try { res.status(200).json(await sortFieldService.getStatusBoard(req.establishment.id)); }
    catch (err) { next(err); }
  },
  async clear(req, res, next) {
    try { res.status(200).json(await sortFieldService.clear(req.employee.id, req.establishment.id, req.params.sortFieldId, req.correlationId)); }
    catch (err) { next(err); }
  },
  subscribeEvents(req, res, next) {
    try { hub.subscribeSortFields(req.establishment.id, res); }
    catch (err) { next(err); }
  },
};

module.exports = sortFieldController;