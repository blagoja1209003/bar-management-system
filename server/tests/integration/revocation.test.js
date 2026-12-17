'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const testDb = require('../helpers/testDb');
const { buildBaseFixture } = require('../helpers/fixtures');

let prisma;
let tabletService;
let workSessionService;
let employeeService;

test.before(async () => {
  prisma = await testDb.start();
  tabletService = require('../../modules/devices/tablet.service');
  workSessionService = require('../../modules/devices/workSession.service');
  employeeService = require('../../modules/identity/employee.service');
});
test.after(async () => {
  await testDb.stop();
});

test('revoking a tablet blocks starting a new work session from it immediately', async () => {
  const { establishment, employeeA, tabletA, adminRole } = await buildBaseFixture(prisma);
  await prisma.employeeRole.create({ data: { employeeId: employeeA.id, roleId: adminRole.id } });

  await tabletService.revokeTablet(employeeA.id, establishment.id, tabletA.id, 'Lost device');

  const freshEmployee = await prisma.employee.create({
    data: {
      establishmentId: establishment.id,
      employeeNumber: 'E999',
      username: `fresh-${Date.now()}`,
      firstName: 'Fresh',
      lastName: 'Worker',
      displayName: 'Fresh Worker',
      workerCredentialType: 'PIN',
      workerSecretHash: 'x',
    },
  });

  await assert.rejects(
    () => workSessionService.startWorkSession(freshEmployee.id, establishment.id, tabletA.id, 'USERNAME_PIN', 'corr'),
    (err) => err.code === 'TABLET_NOT_ACTIVE',
  );
});

test('deactivating an employee bumps authVersion, invalidating any token issued before', async () => {
  const { establishment, employeeA, adminRole } = await buildBaseFixture(prisma);
  await prisma.employeeRole.create({ data: { employeeId: employeeA.id, roleId: adminRole.id } });

  const before = await prisma.employee.findUnique({ where: { id: employeeA.id } });
  await employeeService.deactivateEmployee(employeeA.id, establishment.id, employeeA.id, 'No longer employed');
  const after = await prisma.employee.findUnique({ where: { id: employeeA.id } });

  assert.ok(after.authVersion > before.authVersion, 'authVersion must increase on deactivation');
  assert.equal(after.status, 'INACTIVE');
});