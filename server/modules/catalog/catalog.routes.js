'use strict';

const { Router } = require('express');
const auth = require('../../middleware/auth');
const requireRole = require('../../middleware/requireRole');
const establishmentScope = require('../../middleware/establishmentScope');
const validate = require('../../middleware/validate');
const catalogController = require('./catalog.controller');
const {
  createBarTableSchema, updateBarTableSchema, deactivateBarTableSchema,
  createMenuCategorySchema, updateMenuCategorySchema, deactivateMenuCategorySchema,
  createMenuItemSchema, updateMenuItemSchema, deactivateMenuItemSchema,
  createRoutingRuleSchema, updateRoutingRuleSchema, deactivateRoutingRuleSchema,
} = require('./catalog.schemas');

const router = Router({ mergeParams: true });

router.use(auth, establishmentScope);

// --- Bar tables ---
router.post('/bar-tables', requireRole('ADMINISTRATOR'), validate({ body: createBarTableSchema }), catalogController.barTables.create);
router.get('/bar-tables', requireRole('ADMINISTRATOR', 'ANALYST'), catalogController.barTables.list);
router.get('/bar-tables/:barTableId', requireRole('ADMINISTRATOR', 'ANALYST'), catalogController.barTables.get);
router.patch('/bar-tables/:barTableId', requireRole('ADMINISTRATOR'), validate({ body: updateBarTableSchema }), catalogController.barTables.update);
router.patch(
  '/bar-tables/:barTableId/deactivate',
  requireRole('ADMINISTRATOR'),
  validate({ body: deactivateBarTableSchema }),
  catalogController.barTables.deactivate,
);

// --- Menu categories ---
router.post('/menu-categories', requireRole('ADMINISTRATOR'), validate({ body: createMenuCategorySchema }), catalogController.menuCategories.create);
router.get('/menu-categories', requireRole('ADMINISTRATOR', 'ANALYST', 'WORKER'), catalogController.menuCategories.list);
router.get('/menu-categories/:menuCategoryId', requireRole('ADMINISTRATOR', 'ANALYST', 'WORKER'), catalogController.menuCategories.get);
router.patch(
  '/menu-categories/:menuCategoryId',
  requireRole('ADMINISTRATOR'),
  validate({ body: updateMenuCategorySchema }),
  catalogController.menuCategories.update,
);
router.patch(
  '/menu-categories/:menuCategoryId/deactivate',
  requireRole('ADMINISTRATOR'),
  validate({ body: deactivateMenuCategorySchema }),
  catalogController.menuCategories.deactivate,
);

// --- Menu items ---
router.post('/menu-items', requireRole('ADMINISTRATOR'), validate({ body: createMenuItemSchema }), catalogController.menuItems.create);
router.get('/menu-items', requireRole('ADMINISTRATOR', 'ANALYST', 'WORKER'), catalogController.menuItems.list);
router.get('/menu-items/:menuItemId', requireRole('ADMINISTRATOR', 'ANALYST', 'WORKER'), catalogController.menuItems.get);
router.patch('/menu-items/:menuItemId', requireRole('ADMINISTRATOR'), validate({ body: updateMenuItemSchema }), catalogController.menuItems.update);
router.patch(
  '/menu-items/:menuItemId/deactivate',
  requireRole('ADMINISTRATOR'),
  validate({ body: deactivateMenuItemSchema }),
  catalogController.menuItems.deactivate,
);

// --- Routing rules ---
router.post('/routing-rules', requireRole('ADMINISTRATOR'), validate({ body: createRoutingRuleSchema }), catalogController.routingRules.create);
router.get('/routing-rules', requireRole('ADMINISTRATOR', 'ANALYST'), catalogController.routingRules.list);
router.get('/routing-rules/:routingRuleId', requireRole('ADMINISTRATOR', 'ANALYST'), catalogController.routingRules.get);
router.patch(
  '/routing-rules/:routingRuleId',
  requireRole('ADMINISTRATOR'),
  validate({ body: updateRoutingRuleSchema }),
  catalogController.routingRules.update,
);
router.patch(
  '/routing-rules/:routingRuleId/deactivate',
  requireRole('ADMINISTRATOR'),
  validate({ body: deactivateRoutingRuleSchema }),
  catalogController.routingRules.deactivate,
);

module.exports = router;