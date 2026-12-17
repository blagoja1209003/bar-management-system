'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const errorHandler = require('../../middleware/errorHandler');
const { ConflictError } = require('../../lib/errors');

function fakeRes() {
  const res = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  return res;
}

const quietLogger = { warn() {}, error() {} };

test('errorHandler maps an AppError to its declared status and code', () => {
  const err = new ConflictError('VERSION_CONFLICT', 'The ticket version has changed.');
  const req = { log: quietLogger, correlationId: 'corr-1' };
  const res = fakeRes();

  errorHandler(err, req, res, () => {});

  assert.equal(res.statusCode, 409);
  assert.equal(res.body.error.code, 'VERSION_CONFLICT');
  assert.equal(res.body.error.message, 'The ticket version has changed.');
});

test('errorHandler maps an unknown error to a generic 500 without leaking internals', () => {
  const err = new Error('some internal database detail');
  const req = { log: quietLogger, correlationId: 'corr-2' };
  const res = fakeRes();

  errorHandler(err, req, res, () => {});

  assert.equal(res.statusCode, 500);
  assert.equal(res.body.error.code, 'INTERNAL_SERVER_ERROR');
  assert.ok(!res.body.error.message.includes('database'));
});