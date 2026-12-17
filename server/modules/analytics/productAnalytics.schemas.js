'use strict';

const { z } = require('zod');

const toArray = (val) => (val === undefined ? undefined : Array.isArray(val) ? val : [val]);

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

const rankingQuerySchema = withDateRangeCheck(
  z.object({
    ...dateRangeFields,
    categoryId: z.string().optional(),
    topN: z.coerce.number().int().min(1).max(50).optional(),
  }),
);

const productIdsQuerySchema = withDateRangeCheck(
  z.object({
    ...dateRangeFields,
    productIds: z.preprocess(toArray, z.array(z.string()).max(5)).optional(),
  }),
);

const ticketTimeDeviationQuerySchema = withDateRangeCheck(
  z.object({
    ...dateRangeFields,
    productId: z.string(),
  }),
);

const volumeSpeedQuerySchema = withDateRangeCheck(z.object({ ...dateRangeFields }));

const paretoQuerySchema = withDateRangeCheck(
  z.object({
    ...dateRangeFields,
    groupBy: z.enum(['item', 'category']).optional(),
  }),
);

module.exports = {
  rankingQuerySchema,
  productIdsQuerySchema,
  ticketTimeDeviationQuerySchema,
  volumeSpeedQuerySchema,
  paretoQuerySchema,
};