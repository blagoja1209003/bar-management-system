'use strict';

const employeeService = require('./employee.service');
const workSessionService = require('../devices/workSession.service');
const tokens = require('../../lib/tokens');
const { ACCESS_TOKEN_COOKIE, accessTokenCookieOptions, REFRESH_TOKEN_COOKIE, refreshTokenCookieOptions } = require('../../lib/cookies');
const { UnauthorizedError } = require('../../lib/errors');
const { hub } = require('../../realtime/sse.hub');


const authController = {
    async login(req, res, next) {
        try {
            const result = await employeeService.login(
                { pin: req.body.pin, tablet: req.tablet, username: req.body.username, password: req.body.password },
                req.correlationId,
            );
            const { accessToken, refreshToken, ...responseBody } = result;
            res.cookie(ACCESS_TOKEN_COOKIE, accessToken, accessTokenCookieOptions());
            res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, refreshTokenCookieOptions());
            res.status(200).json(responseBody);
        } catch (err) {
            next(err);
        }
    },
    async refresh(req, res, next) {
        try {
            const token = req.cookies?.[REFRESH_TOKEN_COOKIE];
            if (!token) {
                throw new UnauthorizedError('REFRESH_REQUIRED', 'No refresh token present. Please sign in again.');
            }
            let payload;
            try {
                payload = tokens.verifyRefreshToken(token);
            } catch (err) {
                const decoded = tokens.decode(token);
                if (decoded?.accessMode === 'worker' && decoded.sub) {
                    await workSessionService.endExpiredSession(decoded.sub, req.correlationId).catch(() => { });
                }
                res.clearCookie(ACCESS_TOKEN_COOKIE, accessTokenCookieOptions());
                res.clearCookie(REFRESH_TOKEN_COOKIE, refreshTokenCookieOptions());
                throw new UnauthorizedError('SESSION_ENDED', 'Your session has expired. Please sign in again.');
            }

            const result = await employeeService.refreshSession(payload);
            const { accessToken, refreshToken, ...responseBody } = result;
            res.cookie(ACCESS_TOKEN_COOKIE, accessToken, accessTokenCookieOptions());
            res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, refreshTokenCookieOptions());
            res.status(200).json(responseBody);
        } catch (err){
            next(err);
        }
    },
    async logout(req, res, next) {
        try {
            if (req.employee?.accessMode === 'worker') {
                const session = await require('../devices/workSession.repository').findOpenByEmployee(req.employee.id);
                if (session) {
                    await workSessionService.endWorkSession(req.employee.establishmentId, req.employee.id, session.id, session.startedFromTabletId, 'Logged out', req.correlationId);
                    hub.publish(null, req.employee.establishmentId, 'operations-changed', {reason: 'EMPLOYEE_LOGOUT', queueRevision: null}, req.correlationId);
                }
            }
            // Management logout is cookie-only — no WorkSession ever existed to close.
            res.clearCookie(ACCESS_TOKEN_COOKIE, { ...accessTokenCookieOptions(), maxAge: undefined });
            res.clearCookie(REFRESH_TOKEN_COOKIE, refreshTokenCookieOptions());
            res.status(200).json({ loggedOut: true });
        } catch (err) {
            next(err);
        }
    },
};
module.exports = authController;
