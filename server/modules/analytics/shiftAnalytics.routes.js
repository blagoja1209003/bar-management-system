'use strict';

const { Router } = require('express');
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/requireRole');
const establishmentScope = require('../../middleware/establishmentScope');
const validate = require('../../middleware/validate');
const controller = require('./shiftAnalytics.controller');
const { workloadHeatmapQuerySchema, staffingWorkloadQuerySchema, pileUpQuerySchema, dayOfWeekQuerySchema } = require('./shiftAnalytics.schemas');

const router = Router();

router.use(auth, establishmentScope, requireRole('ADMINISTRATOR', 'ANALYST'));

router.get('/workload-heatmap', validate({ query: workloadHeatmapQuerySchema }), controller.workloadHeatmap);
router.get('/staffing-workload', validate({ query: staffingWorkloadQuerySchema }), controller.staffingWorkload);
router.get('/pile-up', validate({ query: pileUpQuerySchema }), controller.pileUp);
router.get('/day-of-week', validate({ query: dayOfWeekQuerySchema }), controller.dayOfWeek);

module.exports = router;