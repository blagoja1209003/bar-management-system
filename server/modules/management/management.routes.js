'use strict';

const { Router } = require('express');
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/requireRole');
const establishmentScope = require('../../middleware/establishmentScope');
const validate = require('../../middleware/validate');
const managementController = require('./management.controller');
const { ticketHistoryQuerySchema } = require('./management.schemas');

const router = Router();

router.use(auth, establishmentScope, requireRole('ADMINISTRATOR', 'ANALYST'));

router.get('/live-view', managementController.getLiveView);
router.get('/live-view/events', managementController.subscribeLiveEvents);
router.get('/ticket-history/options', managementController.getTicketHistoryOptions);
router.get('/ticket-history', validate({ query: ticketHistoryQuerySchema }), managementController.getTicketHistory);

module.exports = router;