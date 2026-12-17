'use strict';

const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const resolveSingleEstablishment = require('../../middleware/resolveSingleEstablishment');
const posApiKeyAuth = require('../../middleware/posApiKeyAuth');
const validate = require('../../middleware/validate');
const paymentController = require('./payment.controller');
const { paymentConfirmationPayloadSchema } = require('./payment.schemas');

const router = Router();

const paymentConfirmRateLimit = rateLimit({ windowMs: 60_000, max: 60, standardHeaders: true, legacyHeaders: false });

router.post(
  '/confirm',
  paymentConfirmRateLimit,
  posApiKeyAuth,
  resolveSingleEstablishment,
  validate({ body: paymentConfirmationPayloadSchema }),
  paymentController.confirm,
);

module.exports = router;