'use strict';

const { z } = require('zod');

const orderLineInputSchema = z.object({
  externalLineId: z.string().min(1).max(200),
  externalItemId: z.string().max(200).optional(),
  menuItemCode: z.string().max(80).optional(),
  sourceItemName: z.string().min(1).max(255),
  quantity: z.number().positive(),
  modifiersJson: z.any().optional(),
  preparationNotes: z.string().max(2000).optional(),
  sourceCreatedAt: z.coerce.date().optional(),
  sourceVersion: z.string().max(80).optional(),
});

const baseEnvelope = {
  sourceType: z.enum(['SIMULATOR', 'MANUAL', 'POS']),
  externalEventId: z.string().max(200).optional(),
  idempotencyKey: z.string().min(1).max(255),
  eventVersion: z.string().max(80).optional(),
  sourceOccurredAt: z.coerce.date(),
};

const receiveInputEventSchema = z.discriminatedUnion('eventType', [
  z.object({
    ...baseEnvelope,
    eventType: z.literal('ORDER_CREATED'),
    order: z.object({
      externalOrderId: z.string().min(1).max(200),
      externalCheckReference: z.string().max(200).optional(),
      sourceTableReference: z.string().max(150).optional(),
      barTableCode: z.string().max(50).optional(),
      sourceCreatedAt: z.coerce.date(),
      sourceStatus: z.string().min(1).max(40),
      lines: z.array(orderLineInputSchema).min(1),
      comment: z.string().optional(),
    }),
  }),
  z.object({
    ...baseEnvelope,
    eventType: z.literal('ORDER_LINE_CHANGED'),
    orderLine: orderLineInputSchema.extend({ externalOrderId: z.string().min(1).max(200) }),
  }),
  z.object({
    ...baseEnvelope,
    eventType: z.literal('ORDER_LINE_CANCELLED'),
    lineCancellation: z.object({
      externalOrderId: z.string().min(1).max(200),
      externalLineId: z.string().min(1).max(200),
      reason: z.string().max(500).optional(),
    }),
  }),
  z.object({
    ...baseEnvelope,
    eventType: z.literal('ORDER_CANCELLED'),
    orderCancellation: z.object({
      externalOrderId: z.string().min(1).max(200),
      reason: z.string().max(500).optional(),
    }),
  }),
]);

module.exports = { receiveInputEventSchema };