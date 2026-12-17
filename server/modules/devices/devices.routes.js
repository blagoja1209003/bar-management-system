'use strict';

const { Router } = require('express');
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/requireRole');
const establishmentScope = require('../../middleware/establishmentScope');
const validate = require('../../middleware/validate');
const tabletAuth = require('../../middleware/tabletAuth');
const tabletController = require('./tablet.controller');
const workSessionController = require('./workSession.controller');
const tabletStationAssignmentController = require('./tabletStationAssignment.controller');
const resolveSingleEstablishment = require('../../middleware/resolveSingleEstablishment');
const heartbeatController = require('./heartbeat.controller');

const {
  registerTabletSchema,
  activateTabletSchema,
  updateTabletSchema,
  revokeTabletSchema,
  startWorkSessionSchema,
  endWorkSessionSchema,
  assignTabletStationSchema,
  endAssignmentSchema,
} = require('./devices.schemas');

const router = Router({ mergeParams: true });

// Tablet activation is called by the physical device itself, before it has
// any employee identity — no `auth` in front of it, deliberately.
router.post('/tablets/activate', resolveSingleEstablishment, validate({ body: activateTabletSchema }), tabletController.activate);

router.use(auth, establishmentScope);

router.post('/tablets/heartbeat', tabletAuth, heartbeatController.ping);

// --- Tablets (admin-managed) ---
router.post('/tablets', requireRole('ADMINISTRATOR'), validate({ body: registerTabletSchema }), tabletController.register);
router.get('/tablets', requireRole('ADMINISTRATOR', 'ANALYST'), tabletController.list);
router.get('/tablets/:tabletId', requireRole('ADMINISTRATOR', 'ANALYST'), tabletController.get);
router.patch('/tablets/:tabletId', requireRole('ADMINISTRATOR'), validate({ body: updateTabletSchema }), tabletController.update);
router.patch('/tablets/:tabletId/revoke', requireRole('ADMINISTRATOR'), validate({ body: revokeTabletSchema }), tabletController.revoke);
router.get(
  '/tablets/:tabletId/active-assignment',
  requireRole('ADMINISTRATOR', 'ANALYST', 'WORKER'),
  tabletStationAssignmentController.getActiveForTablet,
);

// --- Work sessions (self-service by the logged-in worker) ---
router.post('/work-sessions', requireRole('WORKER', 'ADMINISTRATOR'), validate({ body: startWorkSessionSchema }), workSessionController.start);
router.get('/work-sessions/current', requireRole('WORKER', 'ADMINISTRATOR'), workSessionController.getCurrent);
router.patch(
  '/work-sessions/:workSessionId/end',
  requireRole('WORKER', 'ADMINISTRATOR'),
  validate({ body: endWorkSessionSchema }),
  workSessionController.end,
);


// --- Tablet-station assignments (self-service by the logged-in worker) ---
router.post(
  '/tablet-assignments',
  requireRole('WORKER', 'ADMINISTRATOR'),
  tabletAuth,
  validate({ body: assignTabletStationSchema }),
  tabletStationAssignmentController.assign,
);
router.patch(
  '/tablet-assignments/:assignmentId/end',
  requireRole('WORKER', 'ADMINISTRATOR'),
  validate({ body: endAssignmentSchema }),
  tabletStationAssignmentController.end,
);

module.exports = router;