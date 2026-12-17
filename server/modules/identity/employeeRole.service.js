'use strict';

const prisma = require('../../config/prisma');
const employeeRepository = require('./employee.repository');
const roleRepository = require('./role.repository');
const employeeRoleRepository = require('./employeeRole.repository');
const auditEventRepository = require('../events/auditEvent.repository');
const { NotFoundError, ConflictError } = require('../../lib/errors');

const employeeRoleService = {
    async assignRole(actorEmployeeId, establishmentId, employeeId, roleCode, reason) {
        return prisma.$transaction(async (tx) => {
            const employee = await employeeRepository.findById(employeeId, tx);
            if (!employee || employee.establishmentId !== establishmentId)
                throw new NotFoundError('EMPLOYEE_NOT_FOUND', 'No such employee.');

            const role = await roleRepository.findByCode(roleCode, tx);
            if (!role)
                throw new NotFoundError('ROLE_NOT_FOUND', 'No such role.');

            const alreadyActive = await employeeRoleRepository.findActive(employeeId, role.id, tx);
            if (alreadyActive)
                throw new ConflictError('ROLE_ALREADY_ASSIGNED', 'This employee already has that role.');

            const employeeRole = await employeeRoleRepository.create(
                { employeeId, roleId: role.id, grantedByEmployeeId: actorEmployeeId, reason },
                tx,
            );

            await auditEventRepository.record(tx, {
                establishmentId,
                actorEmployeeId,
                action: 'ROLE_ASSIGNED',
                affectedEntityType: 'Employee',
                affectedEntityId: employeeId,
                newValuesJson: { roleCode },
                reason,
            });

            return employeeRole;
        });
    },

    async listEmployeeRoles(establishmentId, employeeId) {
        const employee = await employeeRepository.findById(employeeId);
        if (!employee || employee.establishmentId !== establishmentId)
            throw new NotFoundError('EMPLOYEE_NOT_FOUND', 'No such employee.');

        return employeeRoleRepository.listActiveByEmployee(employeeId);
    },

    async revokeRole(actorEmployeeId, establishmentId, employeeId, employeeRoleId, reason) {
        return prisma.$transaction(async (tx) => {
            const employeeRole = await employeeRoleRepository.findById(employeeRoleId, tx);
            if (!employeeRole || employeeRole.employeeId !== employeeId || employeeRole.employee.establishmentId !== establishmentId)
                throw new NotFoundError('EMPLOYEE_ROLE_NOT_FOUND', 'No such role assignment.');

            if (employeeRole.revokedAt)
                throw new ConflictError('ROLE_ALREADY_REVOKED', 'This role assignment is already revoked.');

            const updated = await employeeRoleRepository.revoke(employeeRoleId, { revokedAt: new Date(), reason }, tx);

            await employeeRepository.update(employeeId, { authVersion: { increment: 1 } }, tx);

            await auditEventRepository.record(tx, {
                establishmentId,
                actorEmployeeId,
                action: 'ROLE_REVOKED',
                affectedEntityType: 'Employee',
                affectedEntityId: employeeId,
                oldValuesJson: { roleCode: employeeRole.role.code },
                reason,
            });

            return updated;
        });
    },
};

module.exports = employeeRoleService;
