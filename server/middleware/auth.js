'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');
const prisma = require('../config/prisma');
const { UnauthorizedError, ForbiddenError } = require('../lib/errors');

async function auth(req, res, next) {
    try {
        const header = req.headers.authorization || '';
        const [scheme, headerToken] = header.split(' ');
        const bearerToken = scheme === 'Bearer' ? headerToken : null;
        const cookieToken = req.cookies?.[require('../lib/cookies').ACCESS_TOKEN_COOKIE];
        const token = bearerToken || cookieToken;

        if (!token) {
            throw new UnauthorizedError('UNAUTHORIZED', 'A valid bearer token is required.');
        }

        let payload;
        try {
            payload = jwt.verify(token, env.jwtSecret);
        } catch (err) {
            throw new UnauthorizedError('UNAUTHORIZED', 'The access token is invalid or expired.');
        }

        const employee = await prisma.employee.findUnique({
            where: { id: payload.sub },
            include: {
                employeeRoles: { where: { revokedAt: null }, include: { role: true } },
            }
        });

        if (!employee) throw new UnauthorizedError('UNAUTHORIZED', 'The access token no longer refers to a valid employee.');
        if (employee.status !== 'ACTIVE') throw new ForbiddenError('ACCOUNT_DISABLED', 'This account is no longer active.');
        if (employee.authVersion !== payload.authVersion) throw new UnauthorizedError('UNAUTHORIZED', 'The access token has been revoked.');

        const activeRoleCodes = employee.employeeRoles.filter((er) => er.role.isActive).map((er) => er.role.code);

        req.employee = {
            id: employee.id,
            establishmentId: employee.establishmentId,
            roles: activeRoleCodes,
            displayName: employee.displayName,
            accessMode: payload.accessMode,
        };

        return next();
    } catch (err) {
        return next(err);
    }
}

module.exports = auth;
