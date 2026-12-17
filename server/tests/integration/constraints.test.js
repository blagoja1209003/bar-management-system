'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const testDb = require('../helpers/testDb');
const { buildBaseFixture } = require('../helpers/fixtures');
const { randomUUID } = require('node:crypto');

let prisma;

test.before(async () => {
  prisma = await testDb.start();
});
test.after(async () => {
  await testDb.stop();
});

test('at most one active EmployeeRole per (employee, role)', async () => {
  const { employeeA, workerRole } = await buildBaseFixture(prisma);
  // buildBaseFixture already granted WORKER once — a second active grant
  // for the same (employee, role) must be rejected by the partial unique
  // index from manual-constraints.sql.
  await assert.rejects(() => prisma.employeeRole.create({ data: { employeeId: employeeA.id, roleId: workerRole.id } }));
});

test('at most one open WorkSession per employee', async () => {
  const { establishment, employeeA, tabletA } = await buildBaseFixture(prisma);
  // buildBaseFixture already opened one session for employeeA.
  await assert.rejects(() =>
    prisma.workSession.create({
      data: { establishmentId: establishment.id, employeeId: employeeA.id, startedFromTabletId: tabletA.id, startIdentityMethod: 'USERNAME_PIN', correlationId: randomUUID() },
    }),
  );
});

test('at most one active TabletStationAssignment per tablet', async () => {
  const { establishment, station, employeeA, tabletA, sessionA } = await buildBaseFixture(prisma);
  await prisma.tabletStationAssignment.create({
    data: { establishmentId: establishment.id, tabletId: tabletA.id, stationId: station.id, defaultEmployeeId: employeeA.id, workSessionId: sessionA.id, correlationId: randomUUID() },
  });
  const station2 = await prisma.station.create({ data: { establishmentId: establishment.id, code: 'BAR', name: 'Bar' } });
  await assert.rejects(() =>
    prisma.tabletStationAssignment.create({
      data: { establishmentId: establishment.id, tabletId: tabletA.id, stationId: station2.id, defaultEmployeeId: employeeA.id, workSessionId: sessionA.id, correlationId: randomUUID() },
    }),
  );
});

test('at most one active TabletStationAssignment per default employee', async () => {
  const { establishment, station, employeeA, tabletA, tabletB, sessionA } = await buildBaseFixture(prisma);
  await prisma.tabletStationAssignment.create({
    data: { establishmentId: establishment.id, tabletId: tabletA.id, stationId: station.id, defaultEmployeeId: employeeA.id, workSessionId: sessionA.id, correlationId: randomUUID() },
  });
  await assert.rejects(() =>
    prisma.tabletStationAssignment.create({
      data: { establishmentId: establishment.id, tabletId: tabletB.id, stationId: station.id, defaultEmployeeId: employeeA.id, workSessionId: sessionA.id, correlationId: randomUUID() },
    }),
  );
});

test('at most one open TicketResponsibility per ticket', async () => {
  const { establishment, station, employeeA, employeeB, tabletA, sessionA, sessionB } = await buildBaseFixture(prisma);
  const { buildTicketFixture } = require('../helpers/fixtures');
  const { ticket } = await buildTicketFixture(prisma, { establishment, station });

  const startEvent = await prisma.workflowEvent.create({
    data: { stationTicketId: ticket.id, eventType: 'ACCEPTED', idempotencyKey: `k1-${Date.now()}`, correlationId: randomUUID() },
  });
  await prisma.ticketResponsibility.create({
    data: { stationTicketId: ticket.id, employeeId: employeeA.id, workSessionId: sessionA.id, assignmentType: 'ACCEPTANCE', identityMethod: 'DEFAULT_WORKER', startWorkflowEventId: startEvent.id, correlationId: randomUUID() },
  });

  const secondEvent = await prisma.workflowEvent.create({
    data: { stationTicketId: ticket.id, eventType: 'REASSIGNED', idempotencyKey: `k2-${Date.now()}`, correlationId: randomUUID() },
  });
  await assert.rejects(() =>
    prisma.ticketResponsibility.create({
      data: { stationTicketId: ticket.id, employeeId: employeeB.id, workSessionId: sessionB.id, assignmentType: 'MANAGER_REASSIGNMENT', identityMethod: 'MANAGER_REASSIGNMENT', startWorkflowEventId: secondEvent.id, correlationId: randomUUID() },
    }),
  );
});

test('routing rule CHECK constraint rejects both item and category set', async () => {
  const { establishment, station } = await buildBaseFixture(prisma);
  const category = await prisma.menuCategory.create({ data: { establishmentId: establishment.id, code: 'COFFEE', name: 'Coffee' } });
  const item = await prisma.menuItem.create({ data: { establishmentId: establishment.id, menuCategoryId: category.id, code: 'ESP', name: 'Espresso' } });
  const admin = await prisma.employee.findFirst({ where: { establishmentId: establishment.id } });

  await assert.rejects(() =>
    prisma.routingRule.create({
      data: {
        establishmentId: establishment.id,
        menuItemId: item.id,
        menuCategoryId: category.id, // both set — should violate the CHECK constraint
        destinationStationId: station.id,
        createdByEmployeeId: admin.id,
        matchType: 'ITEM',
        priority: 0,
      },
    }),
  );
});