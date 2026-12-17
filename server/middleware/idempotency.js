'use strict';

const prisma = require('../config/prisma');
const { ValidationError } = require('../lib/errors');

function idempotency(routeName) {
    return async function idempotencyMiddleware(req, res, next) {
        try {
            const key = req.headers['idempotency-key'];
            if (!key || typeof key !== 'string')
                throw new ValidationError('IDEMPOTENCY_KEY_REQUIRED', 'The Idempotency-Key header is required for this action.');

            const establishmentId = req.establishment.id;

            const existing = await prisma.idempotencyKey.findUnique({
                where: { establishmentId_route_key: { establishmentId, route: routeName, key } },
            });

            if (existing) {
                if (existing.responseBody === null) {
                    return res.status(existing.responseStatus).send();
                }
                return res.status(existing.responseStatus).json(existing.responseBody);
            }
            const persist = (body) => {
                prisma.idempotencyKey
                    .create({
                        data: { establishmentId, route: routeName, key, responseStatus: res.statusCode, responseBody: body ?? null },
                    })
                    .catch((err) => req.log?.warn({ err }, 'Failed to persist idempotency key'));
            };

            const originalJson = res.json.bind(res);
            res.json = (body) => {
                persist(body);
                return originalJson(body);
            };

            const originalSend = res.send.bind(res);
            res.send = (body) => {
                // Only capture bare no-body sends here (e.g. res.status(204).send()).
                // res.json() already called res.send() internally in some Express
                // versions — guard against double-persisting by checking body is
                // undefined, which is only true for the bare .send() case.
                if (body === undefined) persist(null);
                return originalSend(body);
            };
            return next();
        } catch (err) {
            return next(err);
        }
    };
}
module.exports = idempotency;
