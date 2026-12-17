'use strict';

const { z } = require('zod');

const ticketHistoryQuerySchema = z.object({
  datePreset: z.enum(['current-businessday', 'yesterday', 'last-7-days', 'last-30-days', 'all-time']).optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  stationId: z.string().optional(),
  employeeId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

module.exports = { ticketHistoryQuerySchema };