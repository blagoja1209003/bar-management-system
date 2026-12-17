'use strict';

const tabletService = require('./tablet.service');

const tabletController = {
  async register(req, res, next) {
    try {
      const result = await tabletService.registerTablet(req.employee.id, req.establishment.id, req.body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async activate(req, res, next) {
    try {
      const result = await tabletService.activateTablet(req.establishment.id, req.body.deviceCode, req.body.registrationKey);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async get(req, res, next) {
    try {
      const tablet = await tabletService.getTablet(req.establishment.id, req.params.tabletId);
      res.status(200).json(tablet);
    } catch (err) {
      next(err);
    }
  },

  async list(req, res, next) {
    try {
      const skip = Number(req.query.skip) || 0;
      const take = Math.min(Number(req.query.take) || 50, 100);
      const result = await tabletService.listTablets(req.establishment.id, { skip, take });
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async update(req, res, next) {
    try {
      const tablet = await tabletService.updateTablet(req.employee.id, req.establishment.id, req.params.tabletId, req.body);
      res.status(200).json(tablet);
    } catch (err) {
      next(err);
    }
  },

  async revoke(req, res, next) {
    try {
      const tablet = await tabletService.revokeTablet(req.employee.id, req.establishment.id, req.params.tabletId, req.body.reason);
      res.status(200).json(tablet);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = tabletController;