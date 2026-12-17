'use strict';

const tokens = require('../lib/tokens');
const tabletRepository = require('../modules/devices/tablet.repository');
const { ForbiddenError } = require('../lib/errors');
const TABLET_NOT_VERIFIED = () =>
  new ForbiddenError('TABLET_NOT_VERIFIED', 'This tablet could not be verified. Please re-activate it.');
/**
 * Verifies the X-Tablet-Token header, re-checks the tablet's live status
 * against the database (a revoked tablet is rejected immediately, not
 * just once the token structurally expires — same reasoning as auth.js's
 * live employee re-check), and attaches req.tablet = { id, establishmentId }.
 *
 * Use this on any route that needs to know/trust which physical tablet is
 * calling — e.g. login, so a login attempt can be denied if it's coming
 * from a revoked or unrecognized tablet.
 */
async function tabletAuth(req, res, next) {
  try {
    const token = req.headers['x-tablet-token'];
    if (!token) throw TABLET_NOT_VERIFIED();

    let payload;
    try {
      payload = tokens.verifyTabletToken(token);
    } catch (err) {
      throw TABLET_NOT_VERIFIED();
    }

    const tablet = await tabletRepository.findById(payload.sub);
    if (!tablet || tablet.status !== 'ACTIVE') {
      throw TABLET_NOT_VERIFIED();
    }

    req.tablet = { id: tablet.id, establishmentId: tablet.establishmentId, deviceCode: tablet.deviceCode, displayName: tablet.displayName };
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Same verification, but never rejects the request outright — useful for
 * routes like login, where "no tablet token" and "invalid tablet token"
 * are both meaningful business outcomes (deny the login) rather than a
 * hard 401 before the handler even runs. req.tablet is null if absent or
 * invalid; the controller/service decides what to do with that.
 */
async function tabletAuthOptional(req, res, next) {
  try {
    const token = req.headers['x-tablet-token'];
    if (!token) {
      req.tablet = null;
      return next();
    }

    let payload;
    try {
      payload = tokens.verifyTabletToken(token);
    } catch (err) {
      req.tablet = null;
      return next();
    }

    const tablet = await tabletRepository.findById(payload.sub);
    req.tablet = tablet && tablet.status === 'ACTIVE'
      ? { id: tablet.id, establishmentId: tablet.establishmentId, deviceCode: tablet.deviceCode, displayName: tablet.displayName }
      : null;

    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = tabletAuth;
module.exports.optional = tabletAuthOptional;