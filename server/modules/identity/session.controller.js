'use strict';

const workSessionRepository = require('../devices/workSession.repository');
const { UnauthorizedError } = require('../../lib/errors');

const sessionController = {
    async getCurrent(req, res, next) {
        try {
            if (req.employee.accessMode === 'management') {
                return res.status(200).json({
                    accessMode: 'management',
                    employee: { id: req.employee.id, name: req.employee.displayName },
                });
            }

            // Worker mode: still requires a live, open WorkSession — a worker's
            // shift genuinely can end independently of their token's validity.
            const session = await workSessionRepository.findOpenByEmployee(req.employee.id);
            if (!session || session.establishmentId !== req.employee.establishmentId) {
                throw new UnauthorizedError('SESSION_ENDED', 'Your session has ended. Please sign in again.');
            }

            res.status(200).json({
                accessMode: 'worker',
                employee: { id: req.employee.id, name: req.employee.displayName },
            });
        } catch (err) {
            next(err);
        }
    },
};

module.exports = sessionController;