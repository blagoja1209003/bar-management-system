'use strict';

const prisma = require('../../config/prisma');
const employeeRepository = require('./employee.repository');
const roleRepository = require('./role.repository');
const workSessionRepository = require('../devices/workSession.repository');
const employeeRoleRepository = require('./employeeRole.repository');
const auditEventRepository = require('../events/auditEvent.repository');
const hash = require('../../lib/hash');
const tokens = require('../../lib/tokens');
const pinHash = require('../../lib/pinHash');
const ids = require('../../lib/ids');
const clock = require('../../lib/clock');
const env = require('../../config/env');
const { hub } = require('../../realtime/sse.hub');

const {
    ConflictError,
    NotFoundError,
    UnauthorizedError,
    ForbiddenError,
    LockedError,
} = require('../../lib/errors');
const workSessionService = require('../devices/workSession.service');

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

function toPublicEmployee(employee, roleCodes) {
    return {
        id: employee.id,
        establishmentId: employee.establishmentId,
        employeeNumber: employee.employeeNumber,
        username: employee.username,
        firstName: employee.firstName,
        lastName: employee.lastName,
        displayName: employee.displayName,
        email: employee.email,
        status: employee.status,
        roles: roleCodes,
    };
}

const employeeService = {
    async bootstrapAdministrator({ establishmentId, employeeNumber, username, firstName, lastName, email, password }) {
        return prisma.$transaction(async (tx) => {
            const existingAdminCount = await employeeRepository.countActiveAdministrators(tx);
            if (existingAdminCount > 0)
                throw new ConflictError('ALREADY_BOOTSTRAPPED', 'An administrator already exists for this deployment.');

            const adminRole = await roleRepository.findByCode('ADMINISTRATOR', tx);
            if (!adminRole)
                throw new ConflictError('ROLE_NOT_SEEDED', 'Run the seed script before bootstrapping an administrator.');

            const managementPasswordHash = await hash.create(password);
            const workerSecretHash = await hash.create(ids.uuid());

            const employee = await employeeRepository.create(
                {
                    establishmentId,
                    employeeNumber,
                    username,
                    firstName,
                    lastName,
                    displayName: `${firstName} ${lastName}`,
                    email,
                    workerCredentialType: 'PASSWORD',
                    workerSecretHash,
                    managementPasswordHash,
                    managementAccessStatus: 'ACTIVE',
                    status: 'ACTIVE',
                },
                tx,
            );

            await employeeRoleRepository.create(
                { employeeId: employee.id, roleId: adminRole.id, grantedByEmployeeId: null },
                tx,
            );

            await auditEventRepository.record(tx, {
                establishmentId,
                actorEmployeeId: null,
                action: 'ADMINISTRATOR_BOOTSTRAPPED',
                affectedEntityType: 'Employee',
                affectedEntityId: employee.id,
                newValuesJson: { username, email },
            });

            return toPublicEmployee(employee, ['ADMINISTRATOR']);
        });
    },

    async createEmployee(actorEmployeeId, establishmentId, input) {
        return prisma.$transaction(async (tx) => {
            const workerSecretHash = await hash.create(input.workerCredential);
            const managementPasswordHash = input.managementPassword ? await hash.create(input.managementPassword) : null;

            let workerPinLookupHash = null;
            if (input.workerCredentialType === 'PIN') {
                workerPinLookupHash = pinHash.lookupHash(input.workerCredential);
                const existing = await employeeRepository.findByPinLookupHash(workerPinLookupHash, tx);
                if (existing)
                    throw new ConflictError('PIN_ALREADY_IN_USE', 'This PIN is already in use by another employee. Choose a different PIN.');
            }

            const employee = await employeeRepository.create(
                {
                    establishmentId,
                    employeeNumber: input.employeeNumber,
                    username: input.username,
                    firstName: input.firstName,
                    lastName: input.lastName,
                    displayName: `${input.firstName} ${input.lastName}`,
                    email: input.email ?? null,
                    workerCredentialType: input.workerCredentialType,
                    workerSecretHash,
                    workerPinLookupHash,
                    managementPasswordHash,
                    managementAccessStatus: managementPasswordHash ? 'ACTIVE' : 'NONE',
                },
                tx,
            );

            await auditEventRepository.record(tx, {
                establishmentId,
                actorEmployeeId,
                action: 'EMPLOYEE_CREATED',
                affectedEntityType: 'Employee',
                affectedEntityId: employee.id,
                newValuesJson: { username: input.username, email: input.email ?? null },
            });

            return toPublicEmployee(employee, []);
        });
    },

    async getEmployee(establishmentId, employeeId) {
        const employee = await employeeRepository.findById(employeeId);
        if (!employee || employee.establishmentId !== establishmentId) {
            throw new NotFoundError('EMPLOYEE_NOT_FOUND', 'No such employee.');
        }
        const roles = await employeeRoleRepository.listActiveByEmployee(employeeId);
        return toPublicEmployee(employee, roles.map((r) => r.role.code));
    },

    async listEmployees(establishmentId, { skip, take } = {}) {
        const [employees, total] = await Promise.all([
            employeeRepository.list(establishmentId, { skip, take }),
            employeeRepository.count(establishmentId),
        ]);
        return { employees: employees.map((e) => toPublicEmployee(e, [])), total };
    },

    async updateEmployee(actorEmployeeId, establishmentId, employeeId, input) {
        return prisma.$transaction(async (tx) => {
            const existing = await employeeRepository.findById(employeeId, tx);
            if (!existing || existing.establishmentId !== establishmentId) {
                throw new NotFoundError('EMPLOYEE_NOT_FOUND', 'No such employee.');
            }

            const data = {};
            if (input.firstName) data.firstName = input.firstName;
            if (input.lastName) data.lastName = input.lastName;
            if (input.firstName || input.lastName) {
                data.displayName = `${input.firstName ?? existing.firstName} ${input.lastName ?? existing.lastName}`;
            }
            if (input.email !== undefined) data.email = input.email;

            const updated = await employeeRepository.update(employeeId, data, tx);

            await auditEventRepository.record(tx, {
                establishmentId,
                actorEmployeeId,
                action: 'EMPLOYEE_UPDATED',
                affectedEntityType: 'Employee',
                affectedEntityId: employeeId,
                oldValuesJson: { firstName: existing.firstName, lastName: existing.lastName, email: existing.email },
                newValuesJson: data,
            });

            const roles = await employeeRoleRepository.listActiveByEmployee(employeeId, tx);
            return toPublicEmployee(updated, roles.map((r) => r.role.code));
        });
    },
    async resetWorkerPin(actorEmployeeId, establishmentId, employeeId, newPin) {
        return prisma.$transaction(async (tx) => {
            const employee = await employeeRepository.findById(employeeId, tx);
            if (!employee || employee.establishmentId !== establishmentId) {
                throw new NotFoundError('EMPLOYEE_NOT_FOUND', 'No such employee.');
            }

            const lookupHash = pinHash.lookupHash(newPin);
            const existing = await employeeRepository.findByPinLookupHash(lookupHash, tx);
            if (existing && existing.id !== employeeId) {
                throw new ConflictError('PIN_ALREADY_IN_USE', 'This PIN is already in use by another employee. Choose a different PIN.');
            }

            const workerSecretHash = await hash.create(newPin);

            await employeeRepository.update(
                employeeId,
                {
                    workerSecretHash,
                    workerPinLookupHash: lookupHash,
                    workerCredentialType: 'PIN',
                    // A forgotten/reset PIN means whatever they were logged in with
                    // before is no longer valid — force re-login everywhere, same
                    // as a role revoke or deactivation.
                    authVersion: { increment: 1 },
                    failedLoginCount: 0,
                    lockedUntil: null,
                },
                tx,
            );

            await auditEventRepository.record(tx, {
                establishmentId,
                actorEmployeeId,
                action: 'EMPLOYEE_PIN_RESET',
                affectedEntityType: 'Employee',
                affectedEntityId: employeeId,
            });
        });
    },

    async deactivateEmployee(actorEmployeeId, establishmentId, employeeId, reason) {
        return prisma.$transaction(async (tx) => {
            const existing = await employeeRepository.findById(employeeId, tx);
            if (!existing || existing.establishmentId !== establishmentId) {
                throw new NotFoundError('EMPLOYEE_NOT_FOUND', 'No such employee.');
            }
            if (existing.status !== 'ACTIVE') {
                throw new ConflictError('EMPLOYEE_ALREADY_INACTIVE', 'This employee is already inactive.');
            }

            // Bumping authVersion immediately invalidates any outstanding JWTs
            // for this employee (auth.js checks this on every request).
            const updated = await employeeRepository.update(
                employeeId,
                { status: 'INACTIVE', authVersion: { increment: 1 } },
                tx,
            );

            await auditEventRepository.record(tx, {
                establishmentId,
                actorEmployeeId,
                action: 'EMPLOYEE_DEACTIVATED',
                affectedEntityType: 'Employee',
                affectedEntityId: employeeId,
                reason,
            });

            return toPublicEmployee(updated, []);
        });
    },

    async login({ pin, tablet, username, password }, correlationId) {
        if (pin) {
            return workerLoginByPin(pin, tablet, correlationId);
        }
        return managementLoginByPassword(username, password);
    },
    async refreshSession(refreshTokenPayload) {
        const employee = await employeeRepository.findById(refreshTokenPayload.sub);
        if (!employee) {
            throw new UnauthorizedError('UNAUTHORIZED', 'This refresh token no longer refers to a valid employee.');
        }
        if (employee.status !== 'ACTIVE') {
            throw new ForbiddenError('ACCOUNT_DISABLED', 'This account is no longer active.');
        }
        if (employee.authVersion !== refreshTokenPayload.authVersion) {
            throw new UnauthorizedError('UNAUTHORIZED', 'This refresh token has been revoked.');
        }

        if (refreshTokenPayload.accessMode === 'worker') {
            const session = await workSessionRepository.findOpenByEmployee(employee.id);
            if (!session || session.establishmentId !== employee.establishmentId) {
                throw new UnauthorizedError('SESSION_ENDED', 'Your shift session has ended. Please sign in again.');
            }
        } else if (employee.managementAccessStatus !== 'ACTIVE') {
            throw new ForbiddenError('ACCOUNT_DISABLED', 'Management access is not active for this account.');
        }

        const roles = await employeeRoleRepository.listActiveByEmployee(employee.id);
        const roleCodes = roles.map((r) => r.role.code);

        return {
            accessMode: refreshTokenPayload.accessMode,
            accessToken: tokens.issueAccessToken(employee, refreshTokenPayload.accessMode),
            refreshToken: tokens.issueRefreshToken(employee, refreshTokenPayload.accessMode),
            employee: toPublicEmployee(employee, roleCodes),
        };
    },
};

async function registerFailedAttempt(employee) {
    const failedLoginCount = employee.failedLoginCount + 1;
    const lockedUntil = failedLoginCount >= MAX_FAILED_ATTEMPTS ? new Date(clock.now().getTime() + LOCK_DURATION_MS) : null;
    await employeeRepository.update(employee.id, { failedLoginCount, lockedUntil });
}

async function workerLoginByPin(pin, tablet, correlationId) {
    if (!tablet) {
        throw new ForbiddenError('TABLET_NOT_VERIFIED', 'This tablet is not recognized or has been revoked.');
    }
    const lookupHash = pinHash.lookupHash(pin);
    const employee = await employeeRepository.findByPinLookupHash(lookupHash);

    if (!employee) {
        throw new UnauthorizedError('INVALID_CREDENTIALS', 'Incorrect PIN.');
    }
    if (employee.lockedUntil && employee.lockedUntil > clock.now()) {
        throw new LockedError('ACCOUNT_LOCKED', 'This account is temporarily locked due to repeated failed attempts.');
    }

    const isValid = await hash.verify(employee.workerSecretHash, pin);
    if (!isValid) {
        await registerFailedAttempt(employee);
        throw new UnauthorizedError('INVALID_CREDENTIALS', 'Incorrect PIN.');
    }

    await employeeRepository.update(employee.id, { failedLoginCount: 0, lockedUntil: null, lastLoginAt: clock.now() });

    const accessToken = tokens.issueAccessToken(employee, 'worker');
    const refreshToken = tokens.issueRefreshToken(employee, 'worker');
    const roleCodes = employee.employeeRoles.map((er) => er.role.code);
    if (tablet.establishmentId !== employee.establishmentId) {
        throw new ForbiddenError('TABLET_ESTABLISHMENT_MISMATCH', 'This tablet does not belong to this employee\'s establishment.');
    }

    const session = await workSessionService.getOrStartWorkSession(employee.id, employee.establishmentId, tablet.id, 'USERNAME_PIN', correlationId);

    hub.publish(null, employee.establishmentId, 'operations-changed', { reason: 'EMPLOYEE_LOGIN', queueRevision: null }, correlationId);

    return {
        accessMode: 'worker',
        accessToken,
        refreshToken,
        employee: toPublicEmployee(employee, roleCodes),
        session,
    };
}

async function managementLoginByPassword(username, password) {
    const employee = await employeeRepository.findByUsernameWithRoles(username);

    if (!employee) {
        throw new UnauthorizedError('INVALID_CREDENTIALS', 'Incorrect username or password.');
    }
    if (employee.managementAccessStatus !== 'ACTIVE') {
        throw new ForbiddenError('ACCOUNT_DISABLED', 'Management access is not active for this account.');
    }
    if (employee.lockedUntil && employee.lockedUntil > clock.now()) {
        throw new LockedError('ACCOUNT_LOCKED', 'This account is temporarily locked due to repeated failed attempts.');
    }

    const isValid = await hash.verify(employee.managementPasswordHash, password);
    if (!isValid) {
        await registerFailedAttempt(employee);
        throw new UnauthorizedError('INVALID_CREDENTIALS', 'Incorrect username or password.');
    }

    await employeeRepository.update(employee.id, { failedLoginCount: 0, lockedUntil: null, lastLoginAt: clock.now() });

    const accessToken = tokens.issueAccessToken(employee, 'management');
    const refreshToken = tokens.issueRefreshToken(employee, 'management');
    const roleCodes = employee.employeeRoles.map((er) => er.role.code);

    // No WorkSession — management is a plain authenticated browser session,
    // not a tablet shift. accessMode alone (carried in the JWT) is enough
    // for /api/auth/session to know how to answer.
    return {
        accessMode: 'management',
        accessToken,
        refreshToken,
        employee: toPublicEmployee(employee, roleCodes),
    };
}

module.exports = employeeService;
