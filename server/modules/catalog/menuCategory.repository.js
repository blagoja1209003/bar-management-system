'use strict';

const prisma = require('../../config/prisma');

const menuCategoryRepository = {
  findById(id, tx = prisma) {
    return tx.menuCategory.findUnique({ where: { id } });
  },
  findByCode(establishmentId, code, tx = prisma) {
    return tx.menuCategory.findUnique({ where: { establishmentId_code: { establishmentId, code } } });
  },
  list(establishmentId, { activeOnly = false } = {}, tx = prisma) {
    return tx.menuCategory.findMany({ where: { establishmentId, ...(activeOnly ? { isActive: true } : {}) }, orderBy: { name: 'asc' } });
  },
  create(data, tx = prisma) {
    return tx.menuCategory.create({ data });
  },
  update(id, data, tx = prisma) {
    return tx.menuCategory.update({ where: { id }, data });
  },
};

module.exports = menuCategoryRepository;