'use strict';

const { Router } = require('express');
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/requireRole');
const establishmentScope = require('../../middleware/establishmentScope');

const stationTicketLineController = require('../orders/stationTicketLine.controller');
const ticketResponsibilityController = require('../tickets/ticketResponsibility.controller');
const workflowEventController = require('./workflowEvent.controller');
const auditEventController = require('./auditEvent.controller');

const router = Router({ mergeParams: true });

router.use(auth, establishmentScope);

const READ_ROLES = ['WORKER', 'ADMINISTRATOR', 'ANALYST'];
const MANAGEMENT_READ_ROLES = ['ADMINISTRATOR', 'ANALYST'];

// --- Station ticket lines ---
router.get('/tickets/:stationTicketId/lines', requireRole(...READ_ROLES), stationTicketLineController.list);
router.get('/ticket-lines/:stationTicketLineId', requireRole(...READ_ROLES), stationTicketLineController.get);

// --- Ticket responsibilities (ownership history) ---
router.get('/tickets/:stationTicketId/responsibilities', requireRole(...READ_ROLES), ticketResponsibilityController.list);
router.get('/responsibilities/:ticketResponsibilityId', requireRole(...READ_ROLES), ticketResponsibilityController.get);

// --- Workflow events (the timeline) ---
router.get('/tickets/:stationTicketId/events', requireRole(...READ_ROLES), workflowEventController.listForTicket);
router.get('/tablets/:tabletId/events', requireRole(...MANAGEMENT_READ_ROLES), workflowEventController.listByTablet);
router.get('/workflow-events/:workflowEventId', requireRole(...MANAGEMENT_READ_ROLES), workflowEventController.get);

// --- Audit events ---
router.get('/audit-events', requireRole(...MANAGEMENT_READ_ROLES), auditEventController.list);
router.get('/audit-events/:auditEventId', requireRole(...MANAGEMENT_READ_ROLES), auditEventController.get);

module.exports = router;