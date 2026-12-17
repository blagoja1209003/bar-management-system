'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const testDb = require('../helpers/testDb');
const { buildBaseFixture } = require('../helpers/fixtures');
const { randomUUID } = require('node:crypto');

let prisma;
let inputEventService, routingRuleService, menuCategoryService, menuItemService, ticketService, workflowEventService;

test.before(async () => {
  prisma = await testDb.start();
  inputEventService = require('../../modules/orders/inputEvent.service');
  routingRuleService = require('../../modules/catalog/routingRule.service');
  menuCategoryService = require('../../modules/catalog/menuCategory.service');
  menuItemService = require('../../modules/catalog/menuItem.service');
  ticketService = require('../../modules/tickets/ticket.service');
  workflowEventService = require('../../modules/history/workflowEvent.service');
});
test.after(async () => {
  await testDb.stop();
});

test('full lifecycle: setup -> order -> accept -> complete -> reopen -> complete, with a correct event timeline', async () => {
  const { establishment, station, employeeA, tabletA, adminRole } = await buildBaseFixture(prisma);
  await prisma.employeeRole.create({ data: { employeeId: employeeA.id, roleId: adminRole.id } });
  const admin = await prisma.employee.findUnique({ where: { id: employeeA.id } });

  const category = await menuCategoryService.create(admin.id, establishment.id, { code: 'COFFEE', name: 'Coffee' });
  const item = await menuItemService.create(admin.id, establishment.id, { menuCategoryId: category.id, code: 'ESPRESSO', name: 'Espresso' });
  await routingRuleService.create(admin.id, establishment.id, { menuItemId: item.id, destinationStationId: station.id, priority: 0 });

  const externalOrderId = `order-${Date.now()}`;
  const { barOrderId } = await inputEventService.receiveInputEvent(
    establishment.id,
    establishment,
    {
      sourceType: 'SIMULATOR',
      idempotencyKey: `evt-${Date.now()}`,
      eventType: 'ORDER_CREATED',
      sourceOccurredAt: new Date(),
      order: {
        externalOrderId,
        sourceCreatedAt: new Date(),
        sourceStatus: 'OPEN',
        lines: [{ externalLineId: 'line-1', menuItemCode: 'ESPRESSO', sourceItemName: 'Espresso', quantity: 1 }],
      },
    },
    randomUUID(),
  );
  assert.ok(barOrderId);

  const ticket = await prisma.stationTicket.findFirst({ where: { barOrderId, stationId: station.id } });
  assert.equal(ticket.currentState, 'NEW');

  const { acceptedTicket } = await ticketService.acceptNext(
    establishment.id,
    station.id,
    { expectedTicketId: ticket.id, expectedVersion: ticket.version, actingEmployeeId: employeeA.id, tabletId: tabletA.id },
    randomUUID(),
  );
  assert.equal(acceptedTicket.currentState, 'ACCEPTED');

  const completed = await ticketService.completeTicket(
    establishment.id,
    acceptedTicket.id,
    { expectedVersion: acceptedTicket.version, actingEmployeeId: employeeA.id, tabletId: tabletA.id },
    randomUUID(),
  );
  assert.equal(completed.currentState, 'COMPLETED');

  const orderAfterComplete = await prisma.barOrder.findUnique({ where: { id: barOrderId } });
  assert.equal(orderAfterComplete.preparationStatus, 'COMPLETE');

  const reopened = await ticketService.reopenTicket(
    establishment.id,
    completed.id,
    { expectedVersion: completed.version, reason: 'Guest sent it back — remade with oat milk.', actingAdminId: admin.id },
    randomUUID(),
  );
  assert.equal(reopened.currentState, 'ACCEPTED');

  const orderAfterReopen = await prisma.barOrder.findUnique({ where: { id: barOrderId } });
  assert.equal(orderAfterReopen.preparationStatus, 'IN_PROGRESS');

  const recompleted = await ticketService.completeTicket(
    establishment.id,
    reopened.id,
    { expectedVersion: reopened.version, actingEmployeeId: employeeA.id, tabletId: tabletA.id },
    randomUUID(),
  );
  assert.equal(recompleted.currentState, 'COMPLETED');

  const { events } = await workflowEventService.listWorkflowEventsForTicket(establishment.id, ticket.id);
  const eventTypes = events.map((e) => e.eventType);
  assert.deepEqual(eventTypes, ['AVAILABLE', 'ACCEPTED', 'COMPLETED', 'REOPENED', 'COMPLETED']);
});