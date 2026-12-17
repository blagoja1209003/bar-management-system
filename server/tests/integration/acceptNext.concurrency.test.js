'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const testDb = require('../helpers/testDb');
const { buildBaseFixture, buildTicketFixture } = require('../helpers/fixtures');
const { randomUUID } = require('node:crypto');

let prisma;
let ticketService;

test.before(async () => {
  prisma = await testDb.start();
  ticketService = require('../../modules/tickets/ticket.service');
});
test.after(async () => {
  await testDb.stop();
});

test('two simultaneous acceptNext calls on the same ticket: exactly one wins', async () => {
  const fixture = await buildBaseFixture(prisma);
  const { establishment, station, employeeA, employeeB, tabletA, tabletB } = fixture;
  const { ticket } = await buildTicketFixture(prisma, { establishment, station });

  const [resultA, resultB] = await Promise.allSettled([
    ticketService.acceptNext(
      establishment.id,
      station.id,
      { expectedTicketId: ticket.id, expectedVersion: ticket.version, actingEmployeeId: employeeA.id, tabletId: tabletA.id },
      randomUUID(),
    ),
    ticketService.acceptNext(
      establishment.id,
      station.id,
      { expectedTicketId: ticket.id, expectedVersion: ticket.version, actingEmployeeId: employeeB.id, tabletId: tabletB.id },
      randomUUID(),
    ),
  ]);

  const outcomes = [resultA, resultB];
  const fulfilled = outcomes.filter((o) => o.status === 'fulfilled');
  const rejected = outcomes.filter((o) => o.status === 'rejected');

  assert.equal(fulfilled.length, 1, 'exactly one acceptNext call should succeed');
  assert.equal(rejected.length, 1, 'exactly one acceptNext call should fail');
  assert.equal(rejected[0].reason.code, 'STALE_QUEUE');

  const finalTicket = await prisma.stationTicket.findUnique({ where: { id: ticket.id } });
  assert.equal(finalTicket.currentState, 'ACCEPTED');

  const responsibilities = await prisma.ticketResponsibility.findMany({ where: { stationTicketId: ticket.id } });
  assert.equal(responsibilities.length, 1, 'exactly one TicketResponsibility should have been created');
});

test('completeTicket rejects an employee who is not currently responsible', async () => {
  const fixture = await buildBaseFixture(prisma);
  const { establishment, station, employeeA, employeeB, tabletA } = fixture;
  const { ticket } = await buildTicketFixture(prisma, { establishment, station });

  const { acceptedTicket } = await ticketService.acceptNext(
    establishment.id,
    station.id,
    { expectedTicketId: ticket.id, expectedVersion: ticket.version, actingEmployeeId: employeeA.id, tabletId: tabletA.id },
    randomUUID(),
  );

  await assert.rejects(
    () =>
      ticketService.completeTicket(
        establishment.id,
        acceptedTicket.id,
        { expectedVersion: acceptedTicket.version, actingEmployeeId: employeeB.id, tabletId: tabletA.id },
        randomUUID(),
      ),
    (err) => err.code === 'NOT_RESPONSIBLE',
  );
});