'use strict';

const prisma = require('../../config/prisma');

const employeeRepository = {
    findById(id, tx = prisma) {
        return tx.employee.findUnique({ where: { id } });
    },
    findByUsernameWithRoles(username, tx = prisma) {
        return tx.employee.findUnique({
            where: { username },
            include: { employeeRoles: { where: { revokedAt: null }, include: { role: true } } },
        });
    },
    findByPinLookupHash(pinLookupHash, tx = prisma) {
        return tx.employee.findUnique({
            where: { workerPinLookupHash: pinLookupHash },
            include: { employeeRoles: { where: { revokedAt: null }, include: { role: true } } },
        });
    },
    findByEmail(email, tx = prisma) {
        return tx.employee.findUnique({ where: { email } });
    },
    list(establishmentId, { skip = 0, take = 50 } = {}, tx = prisma) {
        return tx.employee.findMany({
            where: { establishmentId },
            orderBy: { lastName: 'asc' },
            skip,
            take,
        });
    },
    count(establishmentId, tx = prisma) {
        return tx.employee.count({ where: { establishmentId } });
    },
    countActiveAdministrators(tx = prisma) {
        return tx.employeeRole.count({
            where: { revokedAt: null, role: { code: 'ADMINISTRATOR' } },
        });
    },
    create(data, tx = prisma) {
        return tx.employee.create({ data });
    },
    update(id, data, tx = prisma) {
        return tx.employee.update({ where: { id }, data });
    },
};

module.exports = employeeRepository;