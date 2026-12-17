'use strict';

const prisma = require('../../config/prisma');

const employeeRoleRepository = {
    findActive(employeeId, roleId, tx = prisma) {
        return tx.employeeRole.findFirst({ where: { employeeId, roleId, revokedAt: null } });
    },
    listActiveByEmployee(employeeId, tx = prisma) {
        return tx.employeeRole.findMany({
            where: { employeeId, revokedAt: null },
            include: { role: true },
        });
    },
    findById(id, tx = prisma) {
        return tx.employeeRole.findUnique({ where: { id }, include: { role: true, employee: true } });
    },
    create(data, tx = prisma) {
        return tx.employeeRole.create({ data });
    },
    revoke(id, data, tx = prisma) {
        return tx.employeeRole.update({ where: { id }, data });
    },
};

module.exports = employeeRoleRepository;