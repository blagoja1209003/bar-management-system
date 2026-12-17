'use strict';

const { Router } = require('express');
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/requireRole');
const establishmentScope = require('../../middleware/establishmentScope');
const validate = require('../../middleware/validate');
const controller = require('./employeeAnalytics.controller');
const {
  dashboardQuerySchema, speedThroughputQuerySchema, inactivityQueueQuerySchema, ticketDistributionQuerySchema, completionTrendQuerySchema,
} = require('./employeeAnalytics.schemas');

const router = Router();

router.use(auth, establishmentScope, requireRole('ADMINISTRATOR', 'ANALYST'));

router.get('/dashboard', validate({ query: dashboardQuerySchema }), controller.dashboard);
router.get('/speed-throughput', validate({ query: speedThroughputQuerySchema }), controller.speedThroughput);
router.get('/inactivity-queue', validate({ query: inactivityQueueQuerySchema }), controller.inactivityQueue);
router.get('/ticket-time-distribution', validate({ query: ticketDistributionQuerySchema }), controller.ticketTimeDistribution);
router.get('/completion-time-trend', validate({ query: completionTrendQuerySchema }), controller.completionTimeTrend);

module.exports = router;