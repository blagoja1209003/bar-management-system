'use strict';

const { z } = require('zod');

const toArray = (val) => (val === undefined ? undefined : Array.isArray(val) ? val : [val]);

const dateRangeFields = {
  datePreset: z.enum(['today', 'last-7-days', 'last-30-days']).optional(),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
};

// Completion-time trend only supports the two longer presets.
const trendDateRangeFields = {
  datePreset: z.enum(['last-7-days', 'last-30-days']).optional(),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
};

function withDateRangeCheck(schema) {
  return schema.superRefine((data, ctx) => {
    const hasPreset = Boolean(data.datePreset);
    const hasExplicit = Boolean(data.fromDate) && Boolean(data.toDate);
    if (hasPreset === hasExplicit) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Provide either datePreset OR fromDate+toDate, not both or neither.' });
    }
  });
}

const dashboardQuerySchema = withDateRangeCheck(z.object({ ...dateRangeFields, employeeId: z.string() }));
const speedThroughputQuerySchema = withDateRangeCheck(z.object({ ...dateRangeFields }));
const inactivityQueueQuerySchema = withDateRangeCheck(z.object({ ...dateRangeFields }));
const ticketDistributionQuerySchema = withDateRangeCheck(
  z.object({ ...dateRangeFields, employeeIds: z.preprocess(toArray, z.array(z.string()).max(8)).optional() }),
);
const completionTrendQuerySchema = withDateRangeCheck(
  z.object({ ...trendDateRangeFields, productId: z.string(), employeeIds: z.preprocess(toArray, z.array(z.string()).max(5)).optional() }),
);

module.exports = { dashboardQuerySchema, speedThroughputQuerySchema, inactivityQueueQuerySchema, ticketDistributionQuerySchema, completionTrendQuerySchema };