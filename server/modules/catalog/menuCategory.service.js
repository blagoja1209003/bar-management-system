'use strict';

const prisma = require('../../config/prisma');
const menuCategoryRepository = require('./menuCategory.repository');
const auditEventRepository = require('../events/auditEvent.repository');
const { NotFoundError, ConflictError } = require('../../lib/errors');

function toPublicMenuCategory(c) {
  return { id: c.id, establishmentId: c.establishmentId, code: c.code, name: c.name, description: c.description, isActive: c.isActive };
}

const menuCategoryService = {
  async create(actorEmployeeId, establishmentId, input) {
    return prisma.$transaction(async (tx) => {
      const existing = await menuCategoryRepository.findByCode(establishmentId, input.code, tx);
      if (existing) throw new ConflictError('MENU_CATEGORY_CODE_TAKEN', 'A category with this code already exists.');

      const category = await menuCategoryRepository.create({ establishmentId, ...input }, tx);
      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId,
        action: 'MENU_CATEGORY_CREATED',
        affectedEntityType: 'MenuCategory',
        affectedEntityId: category.id,
        newValuesJson: input,
      });
      return toPublicMenuCategory(category);
    });
  },

  async get(establishmentId, menuCategoryId) {
    const category = await menuCategoryRepository.findById(menuCategoryId);
    if (!category || category.establishmentId !== establishmentId) throw new NotFoundError('MENU_CATEGORY_NOT_FOUND', 'No such category.');
    return toPublicMenuCategory(category);
  },

  async list(establishmentId, { activeOnly } = {}) {
    const categories = await menuCategoryRepository.list(establishmentId, { activeOnly });
    return { menuCategories: categories.map(toPublicMenuCategory) };
  },

  async update(actorEmployeeId, establishmentId, menuCategoryId, input) {
    return prisma.$transaction(async (tx) => {
      const existing = await menuCategoryRepository.findById(menuCategoryId, tx);
      if (!existing || existing.establishmentId !== establishmentId) throw new NotFoundError('MENU_CATEGORY_NOT_FOUND', 'No such category.');

      const updated = await menuCategoryRepository.update(menuCategoryId, input, tx);
      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId,
        action: 'MENU_CATEGORY_UPDATED',
        affectedEntityType: 'MenuCategory',
        affectedEntityId: menuCategoryId,
        oldValuesJson: { name: existing.name, description: existing.description },
        newValuesJson: input,
      });
      return toPublicMenuCategory(updated);
    });
  },

  async deactivate(actorEmployeeId, establishmentId, menuCategoryId, reason) {
    return prisma.$transaction(async (tx) => {
      const existing = await menuCategoryRepository.findById(menuCategoryId, tx);
      if (!existing || existing.establishmentId !== establishmentId) throw new NotFoundError('MENU_CATEGORY_NOT_FOUND', 'No such category.');
      if (!existing.isActive) throw new ConflictError('MENU_CATEGORY_ALREADY_INACTIVE', 'This category is already inactive.');

      const activeItemCount = await tx.menuItem.count({ where: { menuCategoryId, isActive: true } });
      if (activeItemCount > 0) {
        throw new ConflictError('MENU_CATEGORY_HAS_ACTIVE_ITEMS', 'Deactivate every menu item in this category first.');
      }

      const updated = await menuCategoryRepository.update(menuCategoryId, { isActive: false }, tx);
      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId,
        action: 'MENU_CATEGORY_DEACTIVATED',
        affectedEntityType: 'MenuCategory',
        affectedEntityId: menuCategoryId,
        reason,
      });
      return toPublicMenuCategory(updated);
    });
  },
};

module.exports = menuCategoryService;