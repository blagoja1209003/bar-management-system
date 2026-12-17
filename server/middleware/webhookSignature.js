'use strict';

const crypto = require('crypto');
const { UnauthorizedError } = require('../lib/errors');

function webhookSignature(secretEnvVar, headerName = 'x-webhook-signature') {
    return function webhookSignatureMiddleware(req, res, next) {
        try {
            const secret = process.env[secretEnvVar];
            if (!secret)
                throw new Error(`${secretEnvVar} is not configured - refusing to accept unsigned webhooks.`);

            const signature = req.headers[headerName];
            if (!signature) {
                throw new UnauthorizedError('MISSING_SIGNATURE', 'This request is missing its webhook signature.');
            }

            const expected = crypto.createHmac('sha256', secret).update(req.rawBody || '').digest('hex');

            const provided = Buffer.from(signature);
            const computed = Buffer.from(expected);

            if (provided.length !== computed.length || !crypto.timingSafeEqual(provided, computed)) {
                throw new UnauthorizedError('INVALID_SIGNATURE', 'The webhook signature does not match.');
            }

            return next();
        }catch(err){
            return next(err);
        }
    };
}

module.exports = webhookSignature;