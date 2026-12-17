'use strict';

const { Router } = require('express');
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/requireRole');
const establishmentScope = require('../../middleware/establishmentScope');
const validate = require('../../middleware/validate');
const controller = require('./productAnalytics.controller');
const {
  rankingQuerySchema,
  productIdsQuerySchema,
  ticketTimeDeviationQuerySchema,
  volumeSpeedQuerySchema,
  paretoQuerySchema,
} = require('./productAnalytics.schemas');

const router = Router();

router.use(auth, establishmentScope, requireRole('ADMINISTRATOR', 'ANALYST'));

router.get('/ranking', validate({ query: rankingQuerySchema }), controller.ranking);
router.get('/sales-trends', validate({ query: productIdsQuerySchema }), controller.salesTrends);
router.get('/time-heatmap', validate({ query: productIdsQuerySchema }), controller.timeHeatmap);
router.get('/ticket-time-deviation', validate({ query: ticketTimeDeviationQuerySchema }), controller.ticketTimeDeviation);
router.get('/volume-speed-matrix', validate({ query: volumeSpeedQuerySchema }), controller.volumeSpeedMatrix);
router.get('/pareto', validate({ query: paretoQuerySchema }), controller.pareto);

module.exports = router;