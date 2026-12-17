'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const testDb = require('../helpers/testDb');
const { buildBaseFixture } = require('../helpers/fixtures');
const tokens = require('../../lib/tokens');

let prisma;
let app;

test.before(async () => {
  prisma = await testDb.start();
  app = require('../../app')();
});
test.after(async () => {
  await testDb.stop();
});

test('a WORKER cannot create a station (ADMINISTRATOR-only route)', async () => {
  const { establishment, employeeA } = await buildBaseFixture(prisma);
  const worker = await prisma.employee.findUnique({ where: { id: employeeA.id } });

  const res = await request(app)
    .post(`/api/establishments/${establishment.id}/stations`)
    .set('Authorization', `Bearer ${tokens.issueAccessToken(worker)}`)
    .send({ code: 'NEW', name: 'New Station' });

  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, 'FORBIDDEN');
});

test('an ADMINISTRATOR can create a station', async () => {
  const { establishment, employeeA, adminRole } = await buildBaseFixture(prisma);
  await prisma.employeeRole.create({ data: { employeeId: employeeA.id, roleId: adminRole.id } });
  const admin = await prisma.employee.findUnique({ where: { id: employeeA.id } });

  const res = await request(app)
    .post(`/api/establishments/${establishment.id}/stations`)
    .set('Authorization', `Bearer ${tokens.issueAccessToken(admin)}`)
    .send({ code: 'NEW', name: 'New Station' });

  assert.equal(res.status, 201);
});

test('an unauthenticated request is rejected with 401', async () => {
  const { establishment } = await buildBaseFixture(prisma);
  const res = await request(app).get(`/api/establishments/${establishment.id}/stations`);
  assert.equal(res.status, 401);
});