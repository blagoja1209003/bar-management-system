'use strict';

const { z } = require('zod');

const loginSchema = z
  .object({
    pin: z.string().regex(/^\d{4,8}$/, 'PIN must be 4-8 digits.').optional(),
    username: z.string().min(1).max(80).optional(),
    password: z.string().min(1).max(200).optional(),
  })
  .refine(
    (data) => Boolean(data.pin) !== (Boolean(data.username) && Boolean(data.password)),
    { message: 'Provide either { pin } (with the X-Tablet-Token header) for a worker login, or { username, password } for a management login.' },
  );

const createEmployeeSchema = z.object({
  employeeNumber: z.string().min(1).max(50),
  username: z.string().min(3).max(80),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email().max(254).optional(),
  workerCredentialType: z.enum(['PIN', 'PASSWORD']),
  workerCredential: z.string().min(4).max(200),
  managementPassword: z.string().min(8).max(200).optional(),
});

const resetPinSchema = z.object({
  pin: z.string().regex(/^\d{4}$/, 'PIN must be exactly 4 digits.'),
});

const updateEmployeeSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  email: z.string().email().max(254).nullable().optional(),
});

const deactivateEmployeeSchema = z.object({
  reason: z.string().min(1).max(500),
});

const assignRoleSchema = z.object({
  roleCode: z.enum(['WORKER', 'ADMINISTRATOR', 'ANALYST']),
  reason: z.string().min(1).max(500).optional(),
});

const revokeRoleSchema = z.object({
  reason: z.string().min(1).max(500),
});

const establishmentParamsSchema = z.object({
  establishmentId: z.string().uuid(),
});

const employeeParamsSchema = z.object({
  establishmentId: z.string().uuid(),
  employeeId: z.string().uuid(),
});

const employeeRoleParamsSchema = z.object({
  establishmentId: z.string().uuid(),
  employeeId: z.string().uuid(),
  employeeRoleId: z.string().uuid(),
});
const forceSignOutSchema = z.object({
  reason: z.string().min(1).max(500).optional(),
});

module.exports = {
  loginSchema,
  createEmployeeSchema,
  updateEmployeeSchema,
  deactivateEmployeeSchema,
  assignRoleSchema,
  revokeRoleSchema,
  establishmentParamsSchema,
  employeeParamsSchema,
  employeeRoleParamsSchema,
  resetPinSchema,
  forceSignOutSchema,
};