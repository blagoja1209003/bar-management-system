'use strict';

const { Router } = require('express');
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/requireRole');
const establishmentScope = require('../../middleware/establishmentScope');
const validate = require('../../middleware/validate');
const inputEventController = require('./inputEvent.controller');
const barOrderController = require('./barOrder.controller');
const { receiveInputEventSchema } = require('./orders.schemas');

const router = Router({ mergeParams: true });

router.use(auth, establishmentScope);

// NOTE: gated behind ADMINISTRATOR for now as a stand-in for a real
// service credential. NFR-19 (webhook signature verification) replaces
// this once an actual POS adapter exists — see the plan's Phase 14 note.
router.post(
  '/input-events',
  requireRole('ADMINISTRATOR'),
  validate({ body: receiveInputEventSchema }),
  inputEventController.receive,
);
router.get('/input-events', requireRole('ADMINISTRATOR', 'ANALYST'), inputEventController.list);
router.get('/input-events/:inputEventId', requireRole('ADMINISTRATOR', 'ANALYST'), inputEventController.get);

//barorders
router.get('/orders', requireRole('ADMINISTRATOR', 'ANALYST'), barOrderController.list);
router.get('/orders/:barOrderId', requireRole('ADMINISTRATOR', 'ANALYST'), barOrderController.get);
router.get('/orders/:barOrderId/lines', requireRole('ADMINISTRATOR', 'ANALYST'), barOrderController.listLines);

module.exports = router;