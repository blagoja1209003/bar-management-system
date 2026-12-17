'use strict';

const { z } = require('zod');

const dateRangeFields = {
  datePreset: z.enum(['today', 'last-7-days', 'last-30-days']).optional(),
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

const workloadHeatmapQuerySchema = withDateRangeCheck(z.object({ ...dateRangeFields, categoryId: z.string().optional() }));
const staffingWorkloadQuerySchema = withDateRangeCheck(z.object({ ...dateRangeFields }));
const pileUpQuerySchema = withDateRangeCheck(z.object({ ...dateRangeFields, categoryId: z.string().optional() }));
const dayOfWeekQuerySchema = withDateRangeCheck(
  z.object({ ...dateRangeFields, weekday: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']), categoryId: z.string().optional() }),
);

module.exports = { workloadHeatmapQuerySchema, staffingWorkloadQuerySchema, pileUpQuerySchema, dayOfWeekQuerySchema };