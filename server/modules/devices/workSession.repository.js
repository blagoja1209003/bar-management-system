'use strict';

const prisma = require('../../config/prisma');

const workSessionRepository = {
    findOpenByEmployee(employeeId, tx = prisma) {
        return tx.workSession.findFirst({ where: { employeeId, endedAt: null } });
    },
    findById(id, tx = prisma) {
        return tx.workSession.findUnique({ where: { id } });
    },
    listOpenByEstablishment(establishmentId, tx = prisma) {
        return tx.workSession.findMany({ where: { establishmentId, endedAt: null }, include: { employee: true } });
    },
    create(data, tx = prisma) {
        return tx.workSession.create({ data });
    },
    end(id, data, tx = prisma) {
        return tx.workSession.update({ where: { id }, data });
    },
    listByEmployee(employeeId, { skip = 0, take = 20 } = {}, tx = prisma) {
        return tx.workSession.findMany({ where: { employeeId }, orderBy: { startedAt: 'desc' }, skip, take });
    },
};
module.exports = workSessionRepository;
