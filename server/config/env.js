'use strict';

require('dotenv').config();

function required(name) {
    const value = process.env[name];
    if (value === undefined || value === '') {
        throw new Error(`Missing required environtment variable: ${name}`);
    }
    return value;
}
function optionalInt(name, fallback) {
    const raw = process.env[name];
    if (raw === undefined || raw === '') return fallback;
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed)) {
        throw new Error(`Environment variable ${name} must be an integer, got "${raw}"`);
    }
    return parsed;
}
const env = {
    nodeEnv: process.env.NODE_ENV || "development",
    port: optionalInt('PORT', 3000),

    databaseUrl: required('DATABASE_URL'),

    jwtSecret: required('JWT_SECRET'),
    jwtExpiresInSeconds: optionalInt('JWT_EXPIRES_IN_SECONDS', 900),

    corsAllowedOrigins: (process.env.CORS_ALLOWED_ORIGINS || '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),

    loginRateLimitWindowMs: optionalInt('LOGIN_RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
    loginRateLimitMax: optionalInt('LOGIN_RATE_LIMIT_MAX', 10),
    reviewRateLimitWindowMs: optionalInt('REVIEW_RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
    reviewRateLimitMax: optionalInt('REVIEW_RATE_LIMIT_MAX', 30),
    maxWorkSessionHours: optionalInt('MAX_WORK_SESSION_HOURS', 16),
    tabletHeartbeatTimeoutMinutes: optionalInt('TABLET_HEARTBEAT_TIMEOUT_MINUTES', 5),

    posWebhookApiKey: process.env.POS_WEBHOOK_API_KEY,

    isProduction: process.env.NODE_ENV === 'production',
};

if (env.isProduction && env.jwtSecret === 'change-me-to-a-long-random-secret') {
    throw new Error('JWT_SECRET must be overridden before running in production');
}

module.exports = env;