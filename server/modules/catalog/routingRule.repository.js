'use strict';

const prisma = require('../../config/prisma');

const routingRuleRepository = {
  findById(id, tx = prisma) {
    return tx.routingRule.findUnique({ where: { id } });
  },
  list(establishmentId, { activeOnly = false } = {}, tx = prisma) {
    return tx.routingRule.findMany({
      where: { establishmentId, ...(activeOnly ? { isActive: true } : {}) },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    });
  },
  create(data, tx = prisma) {
    return tx.routingRule.create({ data });
  },
  update(id, data, tx = prisma) {
    return tx.routingRule.update({ where: { id }, data });
  },
  /**
   * The actual matcher used by order intake (Phase 7). Exact-item rules
   * always outrank category rules for the same item, regardless of
   * priority number — a specific rule beats a general one by design, not
   * by priority tuning. Within the same match type, LOWER priority number
   * wins; ties break on the older rule (createdAt ascending).
   */
  async findBestMatch({ establishmentId, menuItemId, menuCategoryId, asOf }, tx = prisma) {
    const itemMatches = await tx.routingRule.findMany({
      where: {
        establishmentId,
        menuItemId,
        isActive: true,
        validFrom: { lte: asOf },
        OR: [{ validTo: null }, { validTo: { gte: asOf } }],
      },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
      take: 1,
    });
    if (itemMatches.length > 0) return itemMatches[0];

    if (!menuCategoryId) return null;

    const categoryMatches = await tx.routingRule.findMany({
      where: {
        establishmentId,
        menuCategoryId,
        isActive: true,
        validFrom: { lte: asOf },
        OR: [{ validTo: null }, { validTo: { gte: asOf } }],
      },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
      take: 1,
    });
    return categoryMatches[0] ?? null;
  },
};

module.exports = routingRuleRepository;