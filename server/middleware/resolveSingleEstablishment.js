'use strict';

const prisma = require('../config/prisma');
const { NotFoundError, ConflictError } = require('../lib/errors');

/**
 * For the one route that runs before any employee is authenticated
 * (tablet activation) — there's no token to derive an establishment from.
 * Per the deployment model (one establishment per database), this
 * resolves the sole active Establishment row automatically. If a database
 * somehow has more than one, this fails closed rather than guessing.
 */
async function resolveSingleEstablishment(req, res, next) {
  try {
    const establishments = await prisma.establishment.findMany({ where: { isActive: true }, take: 2 });

    if (establishments.length === 0) {
      throw new NotFoundError('ESTABLISHMENT_NOT_FOUND', 'No establishment is configured for this deployment.');
    }
    if (establishments.length > 1) {
      throw new ConflictError('AMBIGUOUS_ESTABLISHMENT', 'Multiple establishments exist; this endpoint requires exactly one.');
    }

    req.establishment = establishments[0];
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = resolveSingleEstablishment;