'use strict';

const { Router } = require('express');
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/requireRole');
const establishmentScope = require('../../middleware/establishmentScope');
const validate = require('../../middleware/validate');
const controller = require('./sortField.controller');
const { createSortFieldSchema, updateSortFieldSchema, deactivateSortFieldSchema } = require('./sortField.schemas');

const router = Router();

router.use(auth, establishmentScope);

// --- Manager configuration ---
router.post('/', requireRole('ADMINISTRATOR'), validate({ body: createSortFieldSchema }), controller.create);
router.get('/', requireRole('ADMINISTRATOR', 'ANALYST'), controller.list);
router.patch('/:sortFieldId', requireRole('ADMINISTRATOR'), validate({ body: updateSortFieldSchema }), controller.update);
router.patch('/:sortFieldId/deactivate', requireRole('ADMINISTRATOR'), validate({ body: deactivateSortFieldSchema }), controller.deactivate);

// --- Waiter/courier board (any worker) ---
router.get('/status', requireRole('WORKER', 'ADMINISTRATOR'), controller.status);
router.patch('/:sortFieldId/clear', requireRole('WORKER', 'ADMINISTRATOR'), controller.clear);
router.get('/events', requireRole('WORKER', 'ADMINISTRATOR', 'ANALYST'), controller.subscribeEvents);

module.exports = router;