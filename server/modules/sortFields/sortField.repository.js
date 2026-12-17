'use strict';

const prisma = require('../../config/prisma');

const sortFieldRepository = {
  findById(id, tx = prisma) {
    return tx.sortField.findUnique({ where: { id } });
  },
  findByLabel(establishmentId, label, tx = prisma) {
    return tx.sortField.findUnique({ where: { establishmentId_label: { establishmentId, label } } });
  },
  list(establishmentId, { activeOnly = false } = {}, tx = prisma) {
    return tx.sortField.findMany({
      where: { establishmentId, ...(activeOnly ? { isActive: true } : {}) },
      orderBy: { displayOrder: 'asc' },
    });
  },
  findNextAvailable(establishmentId, tx = prisma) {
    return tx.sortField.findFirst({
      where: { establishmentId, isActive: true, currentAssignmentId: null },
      orderBy: { displayOrder: 'asc' },
    });
  },
  create(data, tx = prisma) {
    return tx.sortField.create({ data });
  },
  update(id, data, tx = prisma) {
    return tx.sortField.update({ where: { id }, data });
  },

  findOpenAssignmentForOrder(barOrderId, tx = prisma) {
    return tx.sortFieldAssignment.findFirst({ where: { barOrderId, clearedAt: null }, include: { sortField: true } });
  },
  findOpenAssignmentForField(sortFieldId, tx = prisma) {
    return tx.sortFieldAssignment.findFirst({
      where: { sortFieldId, clearedAt: null },
      include: {
        barOrder: { include: { barTable: true, orderLines: true } },
      },
    });
  },
  createAssignment(data, tx = prisma) {
    return tx.sortFieldAssignment.create({ data });
  },
  markReady(assignmentId, tx = prisma) {
    return tx.sortFieldAssignment.update({ where: { id: assignmentId }, data: { readyAt: new Date() } });
  },
  unmarkReady(assignmentId, tx = prisma) {
    return tx.sortFieldAssignment.update({ where: { id: assignmentId }, data: { readyAt: null } });
  },
  clear(assignmentId, clearedByEmployeeId, tx = prisma) {
    return tx.sortFieldAssignment.update({ where: { id: assignmentId }, data: { clearedAt: new Date(), clearedByEmployeeId } });
  },
};

module.exports = sortFieldRepository;