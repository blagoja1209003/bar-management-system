'use strict';

const prisma = require('../../config/prisma');

const roleRepository = {
  findByCode(code, tx = prisma) {
    return tx.role.findUnique({ where: { code } });
  },
  list(tx = prisma) {
    return tx.role.findMany({ where: { isActive: true } });
  },
};

module.exports = roleRepository;