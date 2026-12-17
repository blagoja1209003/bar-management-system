'use strict';

const { Router } = require('express');
const authController = require('./auth.controller');
const validate = require('../../middleware/validate');
const auth = require('../../middleware/auth');
const tabletAuth = require('../../middleware/tabletAuth');
const { loginRateLimit } = require('../../middleware/rateLimit');
const { loginSchema } = require('./identity.schemas');

const router = Router();

router.post('/login', loginRateLimit,tabletAuth.optional, validate({ body: loginSchema }), authController.login);
router.post('/refresh', loginRateLimit, authController.refresh);
router.post('/logout', auth, authController.logout);

module.exports = router;