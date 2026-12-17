'use strict';

const env = require('../config/env');
const { UnauthorizedError } = require('../lib/errors');

function posApiKeyAuth(req, res, next) {
  const provided = req.headers['x-api-key'];
  if (!env.posWebhookApiKey || !provided || provided !== env.posWebhookApiKey) {
    return next(new UnauthorizedError('UNAUTHORIZED', 'Invalid or missing POS API key.'));
  }
  return next();
}

module.exports = posApiKeyAuth;