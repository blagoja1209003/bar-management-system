'use strict';

const barTableService = require('./barTable.service');
const menuCategoryService = require('./menuCategory.service');
const menuItemService = require('./menuItem.service');
const routingRuleService = require('./routingRule.service');

const catalogController = {
  barTables: {
    async create(req, res, next) {
      try {
        res.status(201).json(await barTableService.create(req.employee.id, req.establishment.id, req.body));
      } catch (err) { next(err); }
    },
    async get(req, res, next) {
      try {
        res.status(200).json(await barTableService.get(req.establishment.id, req.params.barTableId));
      } catch (err) { next(err); }
    },
    async list(req, res, next) {
      try {
        res.status(200).json(await barTableService.list(req.establishment.id, { activeOnly: req.query.activeOnly === 'true' }));
      } catch (err) { next(err); }
    },
    async update(req, res, next) {
      try {
        res.status(200).json(await barTableService.update(req.employee.id, req.establishment.id, req.params.barTableId, req.body));
      } catch (err) { next(err); }
    },
    async deactivate(req, res, next) {
      try {
        res.status(200).json(await barTableService.deactivate(req.employee.id, req.establishment.id, req.params.barTableId, req.body.reason));
      } catch (err) { next(err); }
    },
  },

  menuCategories: {
    async create(req, res, next) {
      try {
        res.status(201).json(await menuCategoryService.create(req.employee.id, req.establishment.id, req.body));
      } catch (err) { next(err); }
    },
    async get(req, res, next) {
      try {
        res.status(200).json(await menuCategoryService.get(req.establishment.id, req.params.menuCategoryId));
      } catch (err) { next(err); }
    },
    async list(req, res, next) {
      try {
        res.status(200).json(await menuCategoryService.list(req.establishment.id, { activeOnly: req.query.activeOnly === 'true' }));
      } catch (err) { next(err); }
    },
    async update(req, res, next) {
      try {
        res.status(200).json(await menuCategoryService.update(req.employee.id, req.establishment.id, req.params.menuCategoryId, req.body));
      } catch (err) { next(err); }
    },
    async deactivate(req, res, next) {
      try {
        res
          .status(200)
          .json(await menuCategoryService.deactivate(req.employee.id, req.establishment.id, req.params.menuCategoryId, req.body.reason));
      } catch (err) { next(err); }
    },
  },

  menuItems: {
    async create(req, res, next) {
      try {
        res.status(201).json(await menuItemService.create(req.employee.id, req.establishment.id, req.body));
      } catch (err) { next(err); }
    },
    async get(req, res, next) {
      try {
        res.status(200).json(await menuItemService.get(req.establishment.id, req.params.menuItemId));
      } catch (err) { next(err); }
    },
    async list(req, res, next) {
      try {
        res.status(200).json(
          await menuItemService.list(req.establishment.id, {
            activeOnly: req.query.activeOnly === 'true',
            menuCategoryId: req.query.menuCategoryId,
          }),
        );
      } catch (err) { next(err); }
    },
    async update(req, res, next) {
      try {
        res.status(200).json(await menuItemService.update(req.employee.id, req.establishment.id, req.params.menuItemId, req.body));
      } catch (err) { next(err); }
    },
    async deactivate(req, res, next) {
      try {
        res.status(200).json(await menuItemService.deactivate(req.employee.id, req.establishment.id, req.params.menuItemId, req.body.reason));
      } catch (err) { next(err); }
    },
  },

  routingRules: {
    async create(req, res, next) {
      try {
        res.status(201).json(await routingRuleService.create(req.employee.id, req.establishment.id, req.body));
      } catch (err) { next(err); }
    },
    async get(req, res, next) {
      try {
        res.status(200).json(await routingRuleService.get(req.establishment.id, req.params.routingRuleId));
      } catch (err) { next(err); }
    },
    async list(req, res, next) {
      try {
        res.status(200).json(await routingRuleService.list(req.establishment.id, { activeOnly: req.query.activeOnly === 'true' }));
      } catch (err) { next(err); }
    },
    async update(req, res, next) {
      try {
        res.status(200).json(await routingRuleService.update(req.employee.id, req.establishment.id, req.params.routingRuleId, req.body));
      } catch (err) { next(err); }
    },
    async deactivate(req, res, next) {
      try {
        res
          .status(200)
          .json(await routingRuleService.deactivate(req.employee.id, req.establishment.id, req.params.routingRuleId, req.body.reason));
      } catch (err) { next(err); }
    },
  },
};

module.exports = catalogController;