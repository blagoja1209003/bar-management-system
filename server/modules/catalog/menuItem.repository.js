'use strict';

const prisma = require('../../config/prisma');

const menuItemRepository = {
  findById(id, tx = prisma) {
    return tx.menuItem.findUnique({ where: { id } });
  },
  findByCode(establishmentId, code, tx = prisma) {
    return tx.menuItem.findUnique({ where: { establishmentId_code: { establishmentId, code } } });
  },
  list(establishmentId, { activeOnly = false, menuCategoryId } = {}, tx = prisma) {
    return tx.menuItem.findMany({
      where: { establishmentId, ...(activeOnly ? { isActive: true } : {}), ...(menuCategoryId ? { menuCategoryId } : {}) },
      orderBy: { name: 'asc' },
    });
  },
  create(data, tx = prisma) {
    return tx.menuItem.create({ data });
  },
  update(id, data, tx = prisma) {
    return tx.menuItem.update({ where: { id }, data });
  },
};

module.exports = menuItemRepository;