'use strict';

const { ValidationError } = require('../lib/errors');

function validate({ body, query, params } = {}) {
    return function validateMiddleware(req, res, next) {
        try {
            if (body) req.body = parseOrThrow(body, req.body, 'body');
            if (query) req.validatedQuery = parseOrThrow(query, req.query, 'query');
            if (params) req.params = parseOrThrow(params, req.params, 'params');
            return next();
        } catch (err) {
            return next(err);
        }
    };
}

function parseOrThrow(schema, data, location) {
    const result = schema.safeParse(data);
    if (result.success) return result.data;

    let details;
    try {
        const issues = result.error.issues || result.error.errors || [];
        details = issues.map((issue) => ({
            field: `${location}.${(issue.path || []).join('.')}`,
            message: issue.message,
        }));
    } catch {
        // Fallback if the error shape ever differs from what we expect —
        // still surfaces something useful instead of silently throwing the
        // wrong error class.
        details = [{ field: location, message: result.error?.message || 'Invalid input.' }];
    }

    throw new ValidationError('BAD_REQUEST', 'The request was invalid.', details);
}

module.exports = validate;