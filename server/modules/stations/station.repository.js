'use strict';

const prisma = require('../../config/prisma');

const stationRepository = {
  findById(id, tx = prisma) {
    return tx.station.findUnique({ where: { id } });
  },
  findByCode(establishmentId, code, tx = prisma) {
    return tx.station.findUnique({ where: { establishmentId_code: { establishmentId, code } } });
  },
  list(establishmentId, { activeOnly = false } = {}, tx = prisma) {
    return tx.station.findMany({
      where: { establishmentId, ...(activeOnly ? { isActive: true } : {}) },
      orderBy: { displayOrder: 'asc' },
    });
  },
  create(data, tx = prisma) {
    return tx.station.create({ data });
  },
  update(id, data, tx = prisma) {
    return tx.station.update({ where: { id }, data });
  },
  bumpRevision(stationId, tx = prisma) {
    return tx.station
      .update({ where: { id: stationId }, data: { queueRevision: { increment: 1 } }, select: { queueRevision: true } })
      .then((s) => s.queueRevision);
  },
};

module.exports = stationRepository; 