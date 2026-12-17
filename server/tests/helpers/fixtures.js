'use strict';

const argon2 = require('argon2');
const { randomUUID } = require('node:crypto');

/**
 * Builds a minimal, self-consistent set of rows for tests that need "an
 * establishment with a station, an active tablet, and one worker" without
 * every test re-deriving that setup by hand.
 */
async function buildBaseFixture(prisma) {
  const establishment = await prisma.establishment.create({
    data: { code: `TEST-${Date.now()}`, name: 'Test Bar', ianaTimeZone: 'UTC', businessDayCutoff: new Date('1970-01-01T05:00:00Z') },
  });

  const workerRole = await prisma.role.upsert({
    where: { code: 'WORKER' },
    update: {},
    create: { code: 'WORKER', name: 'Worker' },
  });
  const adminRole = await prisma.role.upsert({
    where: { code: 'ADMINISTRATOR' },
    update: {},
    create: { code: 'ADMINISTRATOR', name: 'Administrator' },
  });

  const pinHash = await argon2.hash('1234');

  const employeeA = await prisma.employee.create({
    data: {
      establishmentId: establishment.id,
      employeeNumber: 'E001',
      username: `worker-a-${Date.now()}`,
      firstName: 'Ana',
      lastName: 'A',
      displayName: 'Ana A',
      workerCredentialType: 'PIN',
      workerSecretHash: pinHash,
    },
  });
  const employeeB = await prisma.employee.create({
    data: {
      establishmentId: establishment.id,
      employeeNumber: 'E002',
      username: `worker-b-${Date.now()}`,
      firstName: 'Bo',
      lastName: 'B',
      displayName: 'Bo B',
      workerCredentialType: 'PIN',
      workerSecretHash: pinHash,
    },
  });
  await prisma.employeeRole.create({ data: { employeeId: employeeA.id, roleId: workerRole.id } });
  await prisma.employeeRole.create({ data: { employeeId: employeeB.id, roleId: workerRole.id } });

  const station = await prisma.station.create({
    data: { establishmentId: establishment.id, code: 'COFFEE', name: 'Coffee' },
  });

  const tabletA = await prisma.tablet.create({
    data: { establishmentId: establishment.id, deviceCode: `tablet-a-${Date.now()}`, displayName: 'Tablet A', registrationKeyHash: 'x', status: 'ACTIVE' },
  });
  const tabletB = await prisma.tablet.create({
    data: { establishmentId: establishment.id, deviceCode: `tablet-b-${Date.now()}`, displayName: 'Tablet B', registrationKeyHash: 'x', status: 'ACTIVE' },
  });

  const sessionA = await prisma.workSession.create({
    data: { establishmentId: establishment.id, employeeId: employeeA.id, startedFromTabletId: tabletA.id, startIdentityMethod: 'USERNAME_PIN', correlationId: randomUUID() },
  });
  const sessionB = await prisma.workSession.create({
    data: { establishmentId: establishment.id, employeeId: employeeB.id, startedFromTabletId: tabletB.id, startIdentityMethod: 'USERNAME_PIN', correlationId: randomUUID() },
  });

  return { establishment, station, employeeA, employeeB, tabletA, tabletB, sessionA, sessionB, adminRole, workerRole };
}

/** A single NEW StationTicket with one line, attached to a fresh BarOrder — the minimum needed to exercise accept/complete. */
async function buildTicketFixture(prisma, { establishment, station }) {
  const barOrder = await prisma.barOrder.create({
    data: {
      establishmentId: establishment.id,
      sourceType: 'SIMULATOR',
      externalOrderId: `order-${Date.now()}-${Math.random()}`,
      sourceCreatedAt: new Date(),
      businessDate: new Date(),
      sourceStatus: 'OPEN',
      correlationId: randomUUID(),
    },
  });
  const orderLine = await prisma.orderLine.create({
    data: {
      barOrderId: barOrder.id,
      externalLineId: 'line-1',
      sourceItemName: 'Espresso',
      quantity: 1,
    },
  });
  const ticket = await prisma.stationTicket.create({
    data: { barOrderId: barOrder.id, stationId: station.id, correlationId: randomUUID() },
  });
  await prisma.stationTicketLine.create({
    data: { stationTicketId: ticket.id, orderLineId: orderLine.id, routedQuantity: 1, correlationId: randomUUID() },
  });

  return { barOrder, orderLine, ticket };
}

module.exports = { buildBaseFixture, buildTicketFixture };