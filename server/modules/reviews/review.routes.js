'use strict';

const { Router } = require('express');
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/requireRole');
const establishmentScope = require('../../middleware/establishmentScope');
const resolveSingleEstablishment = require('../../middleware/resolveSingleEstablishment');
const posApiKeyAuth = require('../../middleware/posApiKeyAuth');
const validate = require('../../middleware/validate');
const rateLimit = require('express-rate-limit');
const reviewController = require('./review.controller');
const { reviewPayloadSchema } = require('./review.schemas');

const router = Router();

const reviewIngestRateLimit = rateLimit({ windowMs: 60_000, max: 60, standardHeaders: true, legacyHeaders: false });

// External ingestion — same shared-key model as the POS order adapter.
router.post(
  '/',
  reviewIngestRateLimit,
  posApiKeyAuth,
  resolveSingleEstablishment,
  validate({ body: reviewPayloadSchema }),
  reviewController.receive,
);

// Internal reads — admin/analyst only.
router.get('/', auth, establishmentScope, requireRole('ADMINISTRATOR', 'ANALYST'), reviewController.list);
router.get('/:reviewId', auth, establishmentScope, requireRole('ADMINISTRATOR', 'ANALYST'), reviewController.get);

module.exports = router;