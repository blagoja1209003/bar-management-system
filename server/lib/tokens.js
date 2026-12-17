'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');

const TABLET_TOKEN_EXPIRES_IN_SECONDS = 60 * 60 * 24 * 365; // 1 year — a tablet's identity should long outlive any single worker's shift
const REFRESH_TOKEN_EXPIRES_IN_SECONDS = 60 * 60 * 10; // 10 hours

const tokens = {
  issueAccessToken(employee, accessMode) {
    return jwt.sign(
      { sub: employee.id, authVersion: employee.authVersion, accessMode },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresInSeconds },
    );
  },

  issueRefreshToken(employee, accessMode){
    return jwt.sign(
      {sub: employee.id, authVersion: employee.authVersion, accessMode, typ: 'refresh'},
      env.jwtSecret,
      {expiresIn: REFRESH_TOKEN_EXPIRES_IN_SECONDS}
    );
  },

  verifyRefreshToken(token){
    const payload = jwt.verify(token, env.jwtSecret);
    if(payload.typ !== 'refresh'){
      throw new Error('Not a refresh token');
    }
    return payload;
  },

  issueTabletToken(tablet) {
    return jwt.sign(
      { sub: tablet.id, typ: 'tablet' },
      env.jwtSecret,
      { expiresIn: TABLET_TOKEN_EXPIRES_IN_SECONDS },
    );
  },

  verifyTabletToken(token) {
    const payload = jwt.verify(token, env.jwtSecret);
    if (payload.typ !== 'tablet') {
      throw new Error('Not a tablet token.');
    }
    return payload;
  },
  decode(token){
    return jwt.decode(token);
  }
};

tokens.REFRESH_TOKEN_EXPIRES_IN_SECONDS = REFRESH_TOKEN_EXPIRES_IN_SECONDS;

module.exports = tokens;