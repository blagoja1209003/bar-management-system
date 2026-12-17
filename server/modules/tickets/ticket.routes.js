'use strict';

const { Router } = require('express');
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/requireRole');
const establishmentScope = require('../../middleware/establishmentScope');
const validate = require('../../middleware/validate');
const idempotency = require('../../middleware/idempotency');
const tabletAuth = require('../../middleware/tabletAuth');
const ticketController = require('./ticket.controller');
const {
  acceptNextSchema,
  acceptSpecificSchema,
  completeTicketSchema,
  reopenTicketSchema,
  reassignTicketSchema,
} = require('./ticket.schemas');

const router = Router({ mergeParams: true });

router.use(auth, establishmentScope);

// --- Queue reads (per station) ---
router.get('/stations/:stationId/tickets', requireRole('WORKER', 'ADMINISTRATOR', 'ANALYST'), tabletAuth, ticketController.getQueue);
router.get('/stations/:stationId/tickets/next', requireRole('WORKER', 'ADMINISTRATOR'), ticketController.getNextPreview);

// --- Single ticket ---
router.get('/tickets/:stationTicketId', requireRole('WORKER', 'ADMINISTRATOR', 'ANALYST'), ticketController.getTicket);

// --- Accept ---
router.post(
  '/stations/:stationId/tickets/next/accept',
  requireRole('WORKER', 'ADMINISTRATOR'),
  tabletAuth,
  validate({ body: acceptNextSchema }),
  idempotency('accept-next-ticket'),
  ticketController.acceptNext,
);
router.post(
  '/stations/:stationId/tickets/:stationTicketId/accept',
  requireRole('WORKER', 'ADMINISTRATOR'),
  tabletAuth,
  validate({ body: acceptSpecificSchema }),
  idempotency('accept-specific-ticket'),
  ticketController.acceptSpecific,
);
router.patch(
  '/tickets/:stationTicketId/complete',
  requireRole('WORKER', 'ADMINISTRATOR'),
  tabletAuth,
  validate({ body: completeTicketSchema }),
  idempotency('complete-ticket'),
  ticketController.complete,
);

// --- Manager-only actions ---
router.patch(
  '/tickets/:stationTicketId/reopen',
  requireRole('ADMINISTRATOR'),
  validate({ body: reopenTicketSchema }),
  ticketController.reopen,
);
router.patch(
  '/tickets/:stationTicketId/reassign',
  requireRole('ADMINISTRATOR'),
  validate({ body: reassignTicketSchema }),
  ticketController.reassign,
);

module.exports = router;