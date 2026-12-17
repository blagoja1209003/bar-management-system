'use strict';

const { z } = require('zod');

const createSortFieldSchema = z.object({
  label: z.string().min(1).max(50),
  displayOrder: z.number().int().min(0).default(0),
});

const updateSortFieldSchema = z.object({
  label: z.string().min(1).max(50).optional(),
  displayOrder: z.number().int().min(0).optional(),
});

const deactivateSortFieldSchema = z.object({ reason: z.string().min(1).max(500) });

module.exports = { createSortFieldSchema, updateSortFieldSchema, deactivateSortFieldSchema };