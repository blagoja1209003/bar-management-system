'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { z } = require('zod');
const validate = require('../../middleware/validate');
const { ValidationError } = require('../../lib/errors');

test('validate() replaces req.body with the parsed/coerced value on success', () => {
  const schema = z.object({ rating: z.coerce.number().int().min(1).max(5) });
  const req = { body: { rating: '5' } };
  let called = false;

  validate({ body: schema })(req, {}, (err) => {
    called = true;
    assert.equal(err, undefined);
  });

  assert.equal(called, true);
  assert.equal(req.body.rating, 5);
  assert.equal(typeof req.body.rating, 'number');
});

test('validate() calls next(ValidationError) with per-field details on failure', () => {
  const schema = z.object({ rating: z.number().int().min(1).max(5) });
  const req = { body: { rating: 9 } };
  let receivedErr;

  validate({ body: schema })(req, {}, (err) => {
    receivedErr = err;
  });

  assert.ok(receivedErr instanceof ValidationError);
  assert.equal(receivedErr.status, 400);
  assert.ok(Array.isArray(receivedErr.details));
  assert.equal(receivedErr.details[0].field, 'body.rating');
});