'use strict';

const { ForbiddenError } = require('../lib/errors');

function requireRole(...allowedRoleCodes){
    return function requireRoleMiddleware(req, res, next){
        if(!req.employee) return next(new ForbiddenError('FORBIDDEN', 'Authentication is required before role checks.'));
        
        const hasAllowedRole = req.employee.roles.some((role) => allowedRoleCodes.includes(role));

        if(!hasAllowedRole) return next(new ForbiddenError('FORBIDDEN', `This action requires one of the following roles: ${allowedRoleCodes.join(', ')}.`));

        return next();
    };
}
module.exports = requireRole;