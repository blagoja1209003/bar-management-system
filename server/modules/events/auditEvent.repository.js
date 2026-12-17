'use strict';
const { randomUUID } = require('node:crypto');
const prisma = require('../../config/prisma');
// Always called with `tx` — the transaction the write it's auditing runs
// in — so the audit row commits atomically with the change it records.
const auditEventRepository = {
  record(tx, data) {
    return tx.auditEvent.create({data: { correlationId: randomUUID(), ...data } });
  },
};

Object.assign(auditEventRepository, {
  findById(id, tx = prisma) {
    return tx.auditEvent.findUnique({ where: { id } });
  },
  list(establishmentId, { skip = 0, take = 50, action, affectedEntityType, affectedEntityId, actorEmployeeId } = {}, tx = prisma) {
    return tx.auditEvent.findMany({
      where: {
        establishmentId,
        ...(action ? { action } : {}),
        ...(affectedEntityType ? { affectedEntityType } : {}),
        ...(affectedEntityId ? { affectedEntityId } : {}),
        ...(actorEmployeeId ? { actorEmployeeId } : {}),
      },
      orderBy: { occurredAt: 'desc' },
      skip,
      take,
    });
  },
  count(establishmentId, { action, affectedEntityType, affectedEntityId, actorEmployeeId } = {}, tx = prisma) {
    return tx.auditEvent.count({
      where: {
        establishmentId,
        ...(action ? { action } : {}),
        ...(affectedEntityType ? { affectedEntityType } : {}),
        ...(affectedEntityId ? { affectedEntityId } : {}),
        ...(actorEmployeeId ? { actorEmployeeId } : {}),
      },
    });
  },
});

module.exports = auditEventRepository;