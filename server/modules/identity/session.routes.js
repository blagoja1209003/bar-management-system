'use strict';

const { Router } = require('express');
const auth = require('../../middleware/auth');
const sessionController = require('./session.controller');

const router = Router();

router.get('/', auth, sessionController.getCurrent);

module.exports = router;