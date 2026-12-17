'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const testDb = require('../helpers/testDb');
const { buildBaseFixture, buildTicketFixture } = require('../helpers/fixtures');

let prisma;
let app;
let tokens;

test.before(async () => {
  prisma = await testDb.start();
  const createApp = require('../../app');
  app = createApp();

  const tokensLib = require('../../lib/tokens');
  tokens = tokensLib;
});
test.after(async () => {
  await testDb.stop();
});

function tokenFor(employee) {
  return tokens.issueAccessToken(employee);
}

test('an employee from establishment A cannot read a station in establishment B', async () => {
  const fixtureA = await buildBaseFixture(prisma);
  const fixtureB = await buildBaseFixture(prisma);

  const adminRoleId = fixtureA.adminRole.id;
  await prisma.employeeRole.create({ data: { employeeId: fixtureA.employeeA.id, roleId: adminRoleId } });
  const adminA = await prisma.employee.findUnique({ where: { id: fixtureA.employeeA.id } });

  const res = await request(app)
    .get(`/api/establishments/${fixtureB.establishment.id}/stations/${fixtureB.station.id}`)
    .set('Authorization', `Bearer ${tokenFor(adminA)}`);

  // establishmentScope 403s before the station lookup even runs, since
  // the token's establishmentId doesn't match the URL's.
  assert.equal(res.status, 403);
});

test('an employee from establishment A cannot accept a ticket belonging to establishment B', async () => {
  const fixtureA = await buildBaseFixture(prisma);
  const fixtureB = await buildBaseFixture(prisma);
  const { ticket } = await buildTicketFixture(prisma, { establishment: fixtureB.establishment, station: fixtureB.station });

  const adminRoleId = fixtureA.adminRole.id;
  await prisma.employeeRole.create({ data: { employeeId: fixtureA.employeeA.id, roleId: adminRoleId } });
  const adminA = await prisma.employee.findUnique({ where: { id: fixtureA.employeeA.id } });

  const res = await request(app)
    .post(`/api/establishments/${fixtureB.establishment.id}/stations/${fixtureB.station.id}/tickets/next/accept`)
    .set('Authorization', `Bearer ${tokenFor(adminA)}`)
    .set('Idempotency-Key', `test-${Date.now()}`)
    .send({ expectedTicketId: ticket.id, expectedVersion: ticket.version, tabletId: fixtureA.tabletA.id });

  assert.equal(res.status, 403);

  const unchangedTicket = await prisma.stationTicket.findUnique({ where: { id: ticket.id } });
  assert.equal(unchangedTicket.currentState, 'NEW', 'the ticket must remain untouched');
});

test('listing employees for establishment A never returns establishment B rows', async () => {
  const fixtureA = await buildBaseFixture(prisma);
  const fixtureB = await buildBaseFixture(prisma);

  const adminRoleId = fixtureA.adminRole.id;
  await prisma.employeeRole.create({ data: { employeeId: fixtureA.employeeA.id, roleId: adminRoleId } });
  const adminA = await prisma.employee.findUnique({ where: { id: fixtureA.employeeA.id } });

  const res = await request(app)
    .get(`/api/establishments/${fixtureA.establishment.id}/employees`)
    .set('Authorization', `Bearer ${tokenFor(adminA)}`);

  assert.equal(res.status, 200);
  const returnedIds = res.body.employees.map((e) => e.id);
  assert.ok(!returnedIds.includes(fixtureB.employeeA.id), 'establishment B employee must not leak into A\'s list');
});