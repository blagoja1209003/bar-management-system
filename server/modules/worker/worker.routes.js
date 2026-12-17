'use strict';

const { Router } = require('express');
const auth = require('../../middleware/auth');
const establishmentScope = require('../../middleware/establishmentScope');
const tabletAuth = require('../../middleware/tabletAuth');
const stationSetupController = require('./stationSetup.controller');

const router = Router();

router.get('/station-setup', auth, establishmentScope, tabletAuth, stationSetupController.get);

module.exports = router;