'use strict';

const prisma = require('../../config/prisma');
const routingRuleRepository = require('./routingRule.repository');
const menuItemRepository = require('./menuItem.repository');
const menuCategoryRepository = require('./menuCategory.repository');
const stationRepository = require('../stations/station.repository');
const auditEventRepository = require('../events/auditEvent.repository');
const clock = require('../../lib/clock');
const { NotFoundError, ValidationError } = require('../../lib/errors');

function toPublicRoutingRule(r) {
  return {
    id: r.id,
    establishmentId: r.establishmentId,
    menuItemId: r.menuItemId,
    menuCategoryId: r.menuCategoryId,
    destinationStationId: r.destinationStationId,
    matchType: r.matchType,
    priority: r.priority,
    isActive: r.isActive,
    validFrom: r.validFrom,
    validTo: r.validTo,
    version: r.version,
  };
}

const routingRuleService = {
  /**
   * Input is expected to already satisfy the ITEM-xor-CATEGORY shape
   * (enforced by the zod schema's .refine below); this is the
   * service-layer half of that rule, checked again here as defense in
   * depth per the plan, in addition to the DB CHECK constraint.
   */
  async create(actorEmployeeId, establishmentId, input) {
    return prisma.$transaction(async (tx) => {
      const hasItem = Boolean(input.menuItemId);
      const hasCategory = Boolean(input.menuCategoryId);
      if (hasItem === hasCategory) {
        throw new ValidationError('ITEM_XOR_CATEGORY_REQUIRED', 'Provide exactly one of menuItemId or menuCategoryId.');
      }

      if (hasItem) {
        const item = await menuItemRepository.findById(input.menuItemId, tx);
        if (!item || item.establishmentId !== establishmentId) throw new NotFoundError('MENU_ITEM_NOT_FOUND', 'No such menu item.');
      } else {
        const category = await menuCategoryRepository.findById(input.menuCategoryId, tx);
        if (!category || category.establishmentId !== establishmentId) throw new NotFoundError('MENU_CATEGORY_NOT_FOUND', 'No such category.');
      }

      const station = await stationRepository.findById(input.destinationStationId, tx);
      if (!station || station.establishmentId !== establishmentId || !station.isActive) {
        throw new NotFoundError('STATION_NOT_FOUND', 'No such active station.');
      }

      const rule = await routingRuleRepository.create(
        {
          establishmentId,
          menuItemId: input.menuItemId ?? null,
          menuCategoryId: input.menuCategoryId ?? null,
          destinationStationId: input.destinationStationId,
          createdByEmployeeId: actorEmployeeId,
          matchType: hasItem ? 'ITEM' : 'CATEGORY',
          priority: input.priority,
          validFrom: input.validFrom ?? clock.now(),
          validTo: input.validTo ?? null,
        },
        tx,
      );

      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId,
        action: 'ROUTING_RULE_CREATED',
        affectedEntityType: 'RoutingRule',
        affectedEntityId: rule.id,
        newValuesJson: input,
      });

      return toPublicRoutingRule(rule);
    });
  },

  async get(establishmentId, routingRuleId) {
    const rule = await routingRuleRepository.findById(routingRuleId);
    if (!rule || rule.establishmentId !== establishmentId) throw new NotFoundError('ROUTING_RULE_NOT_FOUND', 'No such routing rule.');
    return toPublicRoutingRule(rule);
  },

  async list(establishmentId, { activeOnly } = {}) {
    const rules = await routingRuleRepository.list(establishmentId, { activeOnly });
    return { routingRules: rules.map(toPublicRoutingRule) };
  },

  async update(actorEmployeeId, establishmentId, routingRuleId, input) {
    return prisma.$transaction(async (tx) => {
      const existing = await routingRuleRepository.findById(routingRuleId, tx);
      if (!existing || existing.establishmentId !== establishmentId) throw new NotFoundError('ROUTING_RULE_NOT_FOUND', 'No such routing rule.');

      const updated = await routingRuleRepository.update(routingRuleId, { ...input, version: { increment: 1 } }, tx);

      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId,
        action: 'ROUTING_RULE_UPDATED',
        affectedEntityType: 'RoutingRule',
        affectedEntityId: routingRuleId,
        oldValuesJson: { priority: existing.priority, destinationStationId: existing.destinationStationId },
        newValuesJson: input,
      });

      return toPublicRoutingRule(updated);
    });
  },

  async deactivate(actorEmployeeId, establishmentId, routingRuleId, reason) {
    return prisma.$transaction(async (tx) => {
      const existing = await routingRuleRepository.findById(routingRuleId, tx);
      if (!existing || existing.establishmentId !== establishmentId) throw new NotFoundError('ROUTING_RULE_NOT_FOUND', 'No such routing rule.');

      const updated = await routingRuleRepository.update(routingRuleId, { isActive: false, version: { increment: 1 } }, tx);

      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId,
        action: 'ROUTING_RULE_DEACTIVATED',
        affectedEntityType: 'RoutingRule',
        affectedEntityId: routingRuleId,
        reason,
      });

      return toPublicRoutingRule(updated);
    });
  },

  /**
   * The function Phase 7's order intake pipeline calls for every incoming
   * order line. Not exposed over HTTP — internal to the backend. Returns
   * the destinationStationId, or null if nothing matches (an unrouted
   * line, which Phase 7 must handle explicitly rather than silently drop).
   */
  async resolveStationForLine({ establishmentId, menuItemId, menuCategoryId }, tx = prisma) {
    const match = await routingRuleRepository.findBestMatch(
      { establishmentId, menuItemId, menuCategoryId, asOf: clock.now() },
      tx,
    );
    return match ? { destinationStationId: match.destinationStationId, routingRuleId: match.id } : null;
  },
};

module.exports = routingRuleService;