'use strict';

const { z } = require('zod');
const { REVIEW_ISSUE_TYPES } = require('../../lib/reviewIssueTypes');

const issueSchema = z.object({
  order_item_id: z.string().min(1),
  issue_types: z.array(z.enum(REVIEW_ISSUE_TYPES)).min(1),
  comment: z.string().nullable().optional(),
});

const reviewPayloadSchema = z
  .object({
    order_id: z.coerce.number().int(),
    everything_good: z.boolean(),
    issues: z.array(issueSchema),
    submitted_at: z.coerce.date(),
  })
  .refine((data) => (data.everything_good ? data.issues.length === 0 : data.issues.length > 0), {
    message: 'issues must be empty when everything_good is true, and non-empty when it is false.',
  });

module.exports = { reviewPayloadSchema };