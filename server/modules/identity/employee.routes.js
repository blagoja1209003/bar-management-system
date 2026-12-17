'use strict';

const { Router } = require('express');
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/requireRole');
const establishmentScope = require('../../middleware/establishmentScope');
const validate = require('../../middleware/validate');
const employeeController = require('./employee.controller');
const employeeRoleController = require('./employeeRole.controller');
const {
  createEmployeeSchema,
  updateEmployeeSchema,
  deactivateEmployeeSchema,
  assignRoleSchema,
  revokeRoleSchema,
  resetPinSchema,
  forceSignOutSchema,
} = require('./identity.schemas');

const router = Router({mergeParams: true});

router.use(auth, establishmentScope);

//EMPLOYEES
router.post('/', requireRole('ADMINISTRATOR'), validate({ body: createEmployeeSchema }), employeeController.create);
router.get('/', requireRole('ADMINISTRATOR', 'ANALYST'), employeeController.list);
router.get('/:employeeId', requireRole('ADMINISTRATOR', 'ANALYST'), employeeController.get);
router.patch('/:employeeId', requireRole('ADMINISTRATOR'), validate({ body: updateEmployeeSchema }), employeeController.update);
router.patch(
  '/:employeeId/deactivate',
  requireRole('ADMINISTRATOR'),
  validate({ body: deactivateEmployeeSchema }),
  employeeController.deactivate,
);
router.patch(
  '/:employeeId/reset-pin',
  requireRole('ADMINISTRATOR'),
  validate({ body: resetPinSchema }),
  employeeController.resetPin,
);
router.patch(
  '/:employeeId/force-sign-out',
  requireRole('ADMINISTRATOR'),
  validate({ body: forceSignOutSchema }),
  employeeController.forceSignOut,
);

// ROLES
router.post(
  '/:employeeId/roles',
  requireRole('ADMINISTRATOR'),
  validate({ body: assignRoleSchema }),
  employeeRoleController.assign,
);
router.get('/:employeeId/roles', requireRole('ADMINISTRATOR', 'ANALYST'), employeeRoleController.list);
router.patch(
  '/:employeeId/roles/:employeeRoleId/revoke',
  requireRole('ADMINISTRATOR'),
  validate({ body: revokeRoleSchema }),
  employeeRoleController.revoke,
);

module.exports = router;