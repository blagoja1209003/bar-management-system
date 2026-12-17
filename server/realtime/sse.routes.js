'use strict';

const { Router } = require('express');
const auth = require('../middleware/auth');
const establishmentScope = require('../middleware/establishmentScope');
const { hub } = require('./sse.hub');
const stationRepository = require('../modules/stations/station.repository');
const { NotFoundError } = require('../lib/errors');

const router = Router({ mergeParams: true });

router.get('/stations/:stationId/events', auth, establishmentScope, async (req, res, next) => {
  try {
    const station = await stationRepository.findById(req.params.stationId);
    if (!station || station.establishmentId !== req.establishment.id) {
      throw new NotFoundError('STATION_NOT_FOUND', 'No such station.');
    }
    hub.subscribe(req.params.stationId, res);
    // Deliberately no res.json/res.end here — hub.subscribe() takes over
    // the response and keeps it open until the client disconnects.
  } catch (err) {
    next(err);
  }
});

module.exports = router;