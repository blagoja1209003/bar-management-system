'use strict';

const { z } = require('zod');

const createBarTableSchema = z.object({
  code: z.string().min(1).max(50),
  displayName: z.string().min(1).max(100),
  notes: z.string().max(2000).optional(),
});
const updateBarTableSchema = z.object({
  displayName: z.string().min(1).max(100).optional(),
  notes: z.string().max(2000).optional(),
});
const deactivateBarTableSchema = z.object({ reason: z.string().min(1).max(500) });

const createMenuCategorySchema = z.object({
  code: z.string().min(1).max(50),
  name: z.string().min(1).max(100),
  description: z.string().max(2000).optional(),
});
const updateMenuCategorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(2000).optional(),
});
const deactivateMenuCategorySchema = z.object({ reason: z.string().min(1).max(500) });

const createMenuItemSchema = z.object({
  menuCategoryId: z.string().uuid(),
  code: z.string().min(1).max(80),
  name: z.string().min(1).max(150),
  description: z.string().max(2000).optional(),
});
const updateMenuItemSchema = z.object({
  name: z.string().min(1).max(150).optional(),
  description: z.string().max(2000).optional(),
});
const deactivateMenuItemSchema = z.object({ reason: z.string().min(1).max(500) });

const createRoutingRuleSchema = z
  .object({
    menuItemId: z.string().uuid().optional(),
    menuCategoryId: z.string().uuid().optional(),
    destinationStationId: z.string().uuid(),
    priority: z.number().int().min(0),
    validFrom: z.coerce.date().optional(),
    validTo: z.coerce.date().optional(),
  })
  .refine((data) => Boolean(data.menuItemId) !== Boolean(data.menuCategoryId), {
    message: 'Provide exactly one of menuItemId or menuCategoryId.',
    path: ['menuItemId'],
  });

const updateRoutingRuleSchema = z.object({
  destinationStationId: z.string().uuid().optional(),
  priority: z.number().int().min(0).optional(),
  validTo: z.coerce.date().nullable().optional(),
});
const deactivateRoutingRuleSchema = z.object({ reason: z.string().min(1).max(500) });

module.exports = {
  createBarTableSchema,
  updateBarTableSchema,
  deactivateBarTableSchema,
  createMenuCategorySchema,
  updateMenuCategorySchema,
  deactivateMenuCategorySchema,
  createMenuItemSchema,
  updateMenuItemSchema,
  deactivateMenuItemSchema,
  createRoutingRuleSchema,
  updateRoutingRuleSchema,
  deactivateRoutingRuleSchema,
};