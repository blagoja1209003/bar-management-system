'use strict';

const { z } = require('zod');

const acceptNextSchema = z.object({
  expectedTicketId: z.string().uuid(),
  expectedVersion: z.number().int().min(1),
  actingEmployeeId: z.string().uuid(),
});

const acceptSpecificSchema = z.object({
  expectedVersion: z.number().int().min(1),
});

const completeTicketSchema = z.object({
  expectedVersion: z.number().int().min(1),
  expectedResponsibleEmployeeId: z.string().uuid(),
});

const reopenTicketSchema = z.object({
  expectedVersion: z.number().int().min(1),
  reason: z.string().min(1).max(500),
});

const reassignTicketSchema = z.object({
  newEmployeeId: z.string().uuid(),
  reason: z.string().min(1).max(500),
});

module.exports = { acceptNextSchema, acceptSpecificSchema, completeTicketSchema, reopenTicketSchema, reassignTicketSchema };