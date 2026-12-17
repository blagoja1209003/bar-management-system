'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const requireRole = require('../../middleware/requireRole');
const { ForbiddenError } = require('../../lib/errors');

function fakeReqRes(roles) {
  return { req: { employee: roles ? { roles } : undefined }, res: {} };
}

test('requireRole calls next() with no error when the employee has an allowed role', () => {
  const { req, res } = fakeReqRes(['WORKER', 'ANALYST']);
  let called = false;
  requireRole('ADMINISTRATOR', 'ANALYST')(req, res, (err) => {
    called = true;
    assert.equal(err, undefined);
  });
  assert.equal(called, true);
});

test('requireRole calls next(ForbiddenError) when the employee has no allowed role', () => {
  const { req, res } = fakeReqRes(['WORKER']);
  let receivedErr;
  requireRole('ADMINISTRATOR')(req, res, (err) => {
    receivedErr = err;
  });
  assert.ok(receivedErr instanceof ForbiddenError);
  assert.equal(receivedErr.code, 'FORBIDDEN');
});

test('requireRole calls next(ForbiddenError) when req.employee is missing entirely', () => {
  const { req, res } = fakeReqRes(null);
  let receivedErr;
  requireRole('ADMINISTRATOR')(req, res, (err) => {
    receivedErr = err;
  });
  assert.ok(receivedErr instanceof ForbiddenError);
});