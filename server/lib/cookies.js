'use strict';

const env = require('../config/env');
const tokens = require('./tokens');

const ACCESS_TOKEN_COOKIE = 'access_token';
const REFRESH_TOKEN_COOKIE = 'refresh_token';

/**
 * Centralizes cookie options so login (set) and logout (clear) can never
 * drift out of sync — a cookie cleared with different options than it was
 * set with silently fails to clear in some browsers.
 */
function accessTokenCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'strict' : 'lax',
    maxAge: env.jwtExpiresInSeconds * 1000,
    path: '/',
  };
}

function refreshTokenCookieOptions(){
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'strict' : 'lax',
    maxAge: tokens.REFRESH_TOKEN_EXPIRES_IN_SECONDS * 1000,
    path: '/api/auth'
  };
}

module.exports = { ACCESS_TOKEN_COOKIE, accessTokenCookieOptions, REFRESH_TOKEN_COOKIE, refreshTokenCookieOptions};