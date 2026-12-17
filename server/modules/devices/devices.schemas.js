'use strict';

const { z } = require('zod');

const registerTabletSchema = z.object({
  deviceCode: z.string().min(1).max(100),
  displayName: z.string().min(1).max(100),
});

const activateTabletSchema = z.object({
  deviceCode: z.string().min(1).max(100),
  registrationKey: z.string().min(1),
});

const updateTabletSchema = z.object({
  displayName: z.string().min(1).max(100),
});

const revokeTabletSchema = z.object({
  reason: z.string().min(1).max(500),
});

const startWorkSessionSchema = z.object({
  tabletId: z.string().uuid(),
  identityMethod: z.enum(['USERNAME_PIN', 'USERNAME_PASSWORD']),
});

const endWorkSessionSchema = z.object({
  tabletId: z.string().uuid().optional(),
  reason: z.string().min(1).max(500).optional(),
});

const assignTabletStationSchema = z.object({
  stationId: z.string().uuid(),
});

const endAssignmentSchema = z.object({
  reason: z.string().min(1).max(500).optional(),
});

module.exports = {
  registerTabletSchema,
  activateTabletSchema,
  updateTabletSchema,
  revokeTabletSchema,
  startWorkSessionSchema,
  endWorkSessionSchema,
  assignTabletStationSchema,
  endAssignmentSchema,
};