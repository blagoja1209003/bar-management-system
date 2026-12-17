'use strict';

const employeeService = require('./employee.service');
const workSessionService = require('../devices/workSession.service');

const employeeController = {
    async create(req, res, next) {
        try {
            const employee = await employeeService.createEmployee(req.employee.id, req.establishment.id, req.body);
            res.status(201).json(employee);
        } catch (err) {
            next(err);
        }
    },
    async get(req, res, next) {
        try {
            const employee = await employeeService.getEmployee(req.establishment.id, req.params.employeeId);
            res.status(200).json(employee);
        } catch (err) {
            next(err);
        }
    },
    async list(req, res, next) {
        try {
            const skip = Number(req.query.skip) || 0;
            const take = Math.min(Number(req.query.take) || 50, 100);
            const result = await employeeService.listEmployees(req.establishment.id, { skip, take });
            res.status(200).json(result);
        } catch (err) {
            next(err);
        }
    },
    async update(req, res, next) {
        try {
            const employee = await employeeService.updateEmployee(req.employee.id, req.establishment.id, req.params.employeeId, req.body);
            res.status(200).json(employee);
        } catch (err) {
            next(err);
        }
    },
    async resetPin(req, res, next) {
        try {
            await employeeService.resetWorkerPin(req.employee.id, req.establishment.id, req.params.employeeId, req.body.pin);
            res.status(204).send();
        } catch (err) {
            next(err);
        }
    },
    async forceSignOut(req, res, next) {
        try {
            const session = await workSessionService.forceEndWorkSession(
                req.establishment.id, req.employee.id, req.params.employeeId, req.body.reason, req.correlationId,
            );
            res.status(200).json(session);
        } catch (err) {
            next(err);
        }
    },
    async deactivate(req, res, next) {
        try {
            const employee = await employeeService.deactivateEmployee(
                req.employee.id,
                req.establishment.id,
                req.params.employeeId,
                req.body.reason,
            );
            res.status(200).json(employee);
        } catch (err) {
            next(err);
        }
    },
};
module.exports = employeeController;