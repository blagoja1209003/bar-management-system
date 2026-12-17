'use strict';

const prisma = require('../config/prisma');
const { NotFoundError, ForbiddenError } = require('../lib/errors');

/**
 * Derives the acting establishment from the authenticated employee's own
 * establishmentId (set by `auth`) rather than from a URL parameter — a
 * request can no longer act on a different bar's data by editing an id in
 * the URL, because there is no such id in the URL. Must run AFTER `auth`.
 * Attaches req.establishment.
 */
async function establishmentScope(req, res, next) {
  try {
    if (!req.employee) {
      throw new ForbiddenError('FORBIDDEN', 'Authentication is required before establishment scoping.');
    }

    const establishment = await prisma.establishment.findFirst({
      where: { id: req.employee.establishmentId, isActive: true },
    });

    if (!establishment) {
      throw new NotFoundError('ESTABLISHMENT_NOT_FOUND', 'No such establishment.');
    }

    req.establishment = establishment;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = establishmentScope;