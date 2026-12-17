'use strict';

const tabletRepository = require('./tablet.repository');

const heartbeatController = {
  async ping(req, res, next) {
    try {
      await tabletRepository.touchHeartbeat(req.tablet.id);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
};

module.exports = heartbeatController;