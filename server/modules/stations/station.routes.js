'use strict';

const { Router } = require('express');
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/requireRole');
const establishmentScope = require('../../middleware/establishmentScope');
const validate = require('../../middleware/validate');
const stationController = require('./station.controller');
const { createStationSchema, updateStationSchema, deactivateStationSchema } = require('./station.schemas');

const router = Router({ mergeParams: true });

router.use(auth, establishmentScope);

router.post('/', requireRole('ADMINISTRATOR'), validate({ body: createStationSchema }), stationController.create);
router.get('/', requireRole('ADMINISTRATOR', 'ANALYST', 'WORKER'), stationController.list);
router.get('/:stationId', requireRole('ADMINISTRATOR', 'ANALYST', 'WORKER'), stationController.get);
router.patch('/:stationId', requireRole('ADMINISTRATOR'), validate({ body: updateStationSchema }), stationController.update);
router.patch(
  '/:stationId/deactivate',
  requireRole('ADMINISTRATOR'),
  validate({ body: deactivateStationSchema }),
  stationController.deactivate,
);

module.exports = router;