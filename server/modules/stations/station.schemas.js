'use strict';

const { z } = require('zod');

const createStationSchema = z.object({
  code: z.string().min(1).max(50),
  name: z.string().min(1).max(100),
  description: z.string().max(2000).optional(),
  displayOrder: z.number().int().min(0).default(0),
});

const updateStationSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(2000).optional(),
  displayOrder: z.number().int().min(0).optional(),
});

const deactivateStationSchema = z.object({
  reason: z.string().min(1).max(500),
});

module.exports = { createStationSchema, updateStationSchema, deactivateStationSchema };