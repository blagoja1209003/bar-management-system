'use strict';

const employeeRoleService = require('./employeeRole.service');

const employeeRoleController = {
  async assign(req, res, next) {
    try {
      const employeeRole = await employeeRoleService.assignRole(
        req.employee.id,
        req.establishment.id,
        req.params.employeeId,
        req.body.roleCode,
        req.body.reason,
      );
      res.status(201).json(employeeRole);
    } catch (err) {
      next(err);
    }
  },

  async list(req, res, next) {
    try {
      const roles = await employeeRoleService.listEmployeeRoles(req.establishment.id, req.params.employeeId);
      res.status(200).json({ roles });
    } catch (err) {
      next(err);
    }
  },

  async revoke(req, res, next) {
    try {
      const employeeRole = await employeeRoleService.revokeRole(
        req.employee.id,
        req.establishment.id,
        req.params.employeeId,
        req.params.employeeRoleId,
        req.body.reason,
      );
      res.status(200).json(employeeRole);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = employeeRoleController;