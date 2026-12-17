'use strict';

const prisma = require('../../config/prisma');

const tabletStationAssignmentRepository = {
  findActiveByTablet(tabletId, tx = prisma) {
    return tx.tabletStationAssignment.findFirst({ where: { tabletId, endedAt: null } });
  },
  findActiveByEmployee(defaultEmployeeId, tx = prisma) {
    return tx.tabletStationAssignment.findFirst({ where: { defaultEmployeeId, endedAt: null } });
  },
  findById(id, tx = prisma) {
    return tx.tabletStationAssignment.findUnique({ where: { id } });
  },
  create(data, tx = prisma) {
    return tx.tabletStationAssignment.create({ data });
  },
  end(id, data, tx = prisma) {
    return tx.tabletStationAssignment.update({ where: { id }, data });
  },
};

module.exports = tabletStationAssignmentRepository;