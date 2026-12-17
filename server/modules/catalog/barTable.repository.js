'use strict';

const prisma = require('../../config/prisma');

const barTableRepository = {
  findById(id, tx = prisma) {
    return tx.barTable.findUnique({ where: { id } });
  },
  findByCode(establishmentId, code, tx = prisma) {
    return tx.barTable.findUnique({ where: { establishmentId_code: { establishmentId, code } } });
  },
  list(establishmentId, { activeOnly = false } = {}, tx = prisma) {
    return tx.barTable.findMany({ where: { establishmentId, ...(activeOnly ? { isActive: true } : {}) }, orderBy: { code: 'asc' } });
  },
  create(data, tx = prisma) {
    return tx.barTable.create({ data });
  },
  update(id, data, tx = prisma) {
    return tx.barTable.update({ where: { id }, data });
  },
};

module.exports = barTableRepository;