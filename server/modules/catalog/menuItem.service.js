'use strict';

const prisma = require('../../config/prisma');
const menuItemRepository = require('./menuItem.repository');
const menuCategoryRepository = require('./menuCategory.repository');
const auditEventRepository = require('../events/auditEvent.repository');
const { NotFoundError, ConflictError } = require('../../lib/errors');

function toPublicMenuItem(i) {
  return {
    id: i.id,
    establishmentId: i.establishmentId,
    menuCategoryId: i.menuCategoryId,
    code: i.code,
    name: i.name,
    description: i.description,
    isActive: i.isActive,
    version: i.version,
  };
}

const menuItemService = {
  async create(actorEmployeeId, establishmentId, input) {
    return prisma.$transaction(async (tx) => {
      // Enforced explicitly here rather than only trusting the FK, so a
      // cross-establishment category id returns a clean 404 instead of a
      // raw FK violation.
      const category = await menuCategoryRepository.findById(input.menuCategoryId, tx);
      if (!category || category.establishmentId !== establishmentId) {
        throw new NotFoundError('MENU_CATEGORY_NOT_FOUND', 'No such category.');
      }

      const existing = await menuItemRepository.findByCode(establishmentId, input.code, tx);
      if (existing) throw new ConflictError('MENU_ITEM_CODE_TAKEN', 'A menu item with this code already exists.');

      const menuItem = await menuItemRepository.create({ establishmentId, ...input }, tx);
      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId,
        action: 'MENU_ITEM_CREATED',
        affectedEntityType: 'MenuItem',
        affectedEntityId: menuItem.id,
        newValuesJson: input,
      });
      return toPublicMenuItem(menuItem);
    });
  },

  async get(establishmentId, menuItemId) {
    const menuItem = await menuItemRepository.findById(menuItemId);
    if (!menuItem || menuItem.establishmentId !== establishmentId) throw new NotFoundError('MENU_ITEM_NOT_FOUND', 'No such menu item.');
    return toPublicMenuItem(menuItem);
  },

  async list(establishmentId, { activeOnly, menuCategoryId } = {}) {
    const menuItems = await menuItemRepository.list(establishmentId, { activeOnly, menuCategoryId });
    return { menuItems: menuItems.map(toPublicMenuItem) };
  },

  async update(actorEmployeeId, establishmentId, menuItemId, input) {
    return prisma.$transaction(async (tx) => {
      const existing = await menuItemRepository.findById(menuItemId, tx);
      if (!existing || existing.establishmentId !== establishmentId) throw new NotFoundError('MENU_ITEM_NOT_FOUND', 'No such menu item.');

      const updated = await menuItemRepository.update(
        menuItemId,
        { ...input, version: { increment: 1 } },
        tx,
      );
      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId,
        action: 'MENU_ITEM_UPDATED',
        affectedEntityType: 'MenuItem',
        affectedEntityId: menuItemId,
        oldValuesJson: { name: existing.name, description: existing.description },
        newValuesJson: input,
      });
      return toPublicMenuItem(updated);
    });
  },

  async deactivate(actorEmployeeId, establishmentId, menuItemId, reason) {
    return prisma.$transaction(async (tx) => {
      const existing = await menuItemRepository.findById(menuItemId, tx);
      if (!existing || existing.establishmentId !== establishmentId) throw new NotFoundError('MENU_ITEM_NOT_FOUND', 'No such menu item.');
      if (!existing.isActive) throw new ConflictError('MENU_ITEM_ALREADY_INACTIVE', 'This menu item is already inactive.');

      const updated = await menuItemRepository.update(menuItemId, { isActive: false, version: { increment: 1 } }, tx);
      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId,
        action: 'MENU_ITEM_DEACTIVATED',
        affectedEntityType: 'MenuItem',
        affectedEntityId: menuItemId,
        reason,
      });
      return toPublicMenuItem(updated);
    });
  },
};

module.exports = menuItemService;