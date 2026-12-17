'use strict';

const prisma = require('../../config/prisma');
const inputEventRepository = require('./inputEvent.repository');
const barOrderRepository = require('./barOrder.repository');
const orderLineRepository = require('./orderLine.repository');
const stationTicketRepository = require('./stationTicket.repository');
const stationTicketLineRepository = require('./stationTicketLine.repository');
const stationRepository = require('../stations/station.repository');
const workflowEventRepository = require('../events/workflowEvent.repository');
const menuItemRepository = require('../catalog/menuItem.repository');
const barTableRepository = require('../catalog/barTable.repository');
const routingRuleService = require('../catalog/routingRule.service');
const { computeBusinessDate } = require('../../lib/businessDay');
const { ValidationError } = require('../../lib/errors');
const { hub } = require('../../realtime/sse.hub');

function toPublicInputEvent(e) {
  return {
    id: e.id,
    establishmentId: e.establishmentId,
    barOrderId: e.barOrderId,
    sourceType: e.sourceType,
    eventType: e.eventType,
    processingStatus: e.processingStatus,
    failureCode: e.failureCode,
    failureReason: e.failureReason,
    receivedAt: e.receivedAt,
    processedAt: e.processedAt,
  };
}

const inputEventService = {
  async receiveInputEvent(establishmentId, establishment, payload, correlationId) {
    const existing = await inputEventRepository.findByIdempotencyKey(
      establishmentId,
      payload.sourceType,
      payload.idempotencyKey,
    );
    if (existing) {
      return { replayed: true, inputEvent: toPublicInputEvent(existing) };
    }

    const inputEvent = await inputEventRepository.create({
      establishmentId,
      sourceType: payload.sourceType,
      externalEventId: payload.externalEventId ?? null,
      idempotencyKey: payload.idempotencyKey,
      eventType: payload.eventType,
      eventVersion: payload.eventVersion ?? null,
      payloadJson: payload,
      sourceOccurredAt: payload.sourceOccurredAt,
      correlationId,
    });

    try {
      const result = await prisma.$transaction(async (tx) => {
        const handler = HANDLERS[payload.eventType];
        if (!handler) {
          throw new ValidationError('UNKNOWN_EVENT_TYPE', `No handler for eventType "${payload.eventType}".`);
        }
        return handler(tx, { establishment, inputEvent, payload, correlationId });
      });

      const processed = await inputEventRepository.markProcessed(inputEvent.id, result.barOrderId ?? null);

      // --- NEW in Phase 10 ---
      // Publish AFTER the transaction has committed and markProcessed has
      // run — never from inside the transaction, in case it rolled back.
      // `result.touchedStations` is a Set<stationId> that every handler
      // below fills in as it creates/updates tickets.
      for (const stationId of result.touchedStations || []) {
        const queueRevision = await stationRepository.bumpRevision(stationId);
        hub.publish(stationId, establishmentId, 'operations-changed', { reason: 'ORDER_CHANGED', queueRevision }, correlationId);
      }
      // --- end new ---

      return {
        replayed: false,
        inputEvent: toPublicInputEvent(processed),
        barOrderId: result.barOrderId ?? null,
        unroutedLines: result.unroutedLines ?? [],
      };
    } catch (err) {
      const code = err.code || 'PROCESSING_FAILED';
      const message = err.message || 'Unknown processing error.';
      await inputEventRepository.markFailed(inputEvent.id, code, message);
      throw err;
    }
  },

  async getInputEvent(establishmentId, inputEventId) {
    const event = await inputEventRepository.findById(inputEventId);
    if (!event || event.establishmentId !== establishmentId) {
      const { NotFoundError } = require('../../lib/errors');
      throw new NotFoundError('INPUT_EVENT_NOT_FOUND', 'No such input event.');
    }
    return toPublicInputEvent(event);
  },

  async listInputEvents(establishmentId, { skip, take, processingStatus } = {}) {
    const events = await inputEventRepository.list(establishmentId, { skip, take, processingStatus });
    return { inputEvents: events.map(toPublicInputEvent) };
  },
};

// --- Handlers -------------------------------------------------------------
// Every handler now creates `const touchedStations = new Set();` up front,
// passes it into createLineAndRoute (which adds to it), adds to it directly
// wherever it writes a WorkflowEvent for an existing ticket, and includes
// it in its return value.

async function handleOrderCreated(tx, { establishment, inputEvent, payload, correlationId }) {
  const { order } = payload;
  const touchedStations = new Set(); // <-- NEW

  const alreadyExists = await barOrderRepository.findByExternalOrderId(
    establishment.id,
    payload.sourceType,
    order.externalOrderId,
    tx,
  );
  if (alreadyExists) {
    const err = new ValidationError('ORDER_ALREADY_EXISTS', `Order ${order.externalOrderId} was already received.`);
    err.code = 'ORDER_ALREADY_EXISTS';
    throw err;
  }

  let barTableId = null;
  if (order.barTableCode) {
    const barTable = await barTableRepository.findByCode(establishment.id, order.barTableCode, tx);
    barTableId = barTable ? barTable.id : null;
  }

  const businessDate = computeBusinessDate(establishment, new Date(order.sourceCreatedAt));

  const barOrder = await barOrderRepository.create(
    {
      establishmentId: establishment.id,
      barTableId,
      sourceType: payload.sourceType,
      externalOrderId: order.externalOrderId,
      externalCheckReference: order.externalCheckReference ?? null,
      sourceTableReference: order.sourceTableReference ?? null,
      sourceCreatedAt: order.sourceCreatedAt,
      businessDate,
      sourceStatus: order.sourceStatus,
      lastSourceVersion: payload.eventVersion ?? null,
      correlationId,
      sourceComment: order.comment ?? null,
    },
    tx,
  );

  const unroutedLines = [];
  for (const line of order.lines) {
    await createLineAndRoute(tx, { establishment, barOrder, inputEvent, line, correlationId, unroutedLines, touchedStations });
  }

  return { barOrderId: barOrder.id, unroutedLines, touchedStations };
}

async function handleOrderLineChanged(tx, { establishment, inputEvent, payload, correlationId }) {
  const { orderLine: linePayload } = payload;
  const touchedStations = new Set();

  const barOrder = await barOrderRepository.findByExternalOrderId(
    establishment.id,
    payload.sourceType,
    linePayload.externalOrderId,
    tx,
  );
  if (!barOrder) {
    const err = new ValidationError(
      'ORDER_NOT_FOUND',
      `Order ${linePayload.externalOrderId} has not been received yet — this event may have arrived out of order.`,
    );
    err.code = 'ORDER_NOT_FOUND';
    throw err;
  }

  const existingLine = await orderLineRepository.findByExternalLineId(barOrder.id, linePayload.externalLineId, tx);
  const unroutedLines = [];

  if (!existingLine) {
    await createLineAndRoute(tx, { establishment, barOrder, inputEvent, line: linePayload, correlationId, unroutedLines, touchedStations });
    return { barOrderId: barOrder.id, unroutedLines, touchedStations };
  }

  const mappedMenuItem = linePayload.menuItemCode
    ? await menuItemRepository.findByCode(establishment.id, linePayload.menuItemCode, tx)
    : null;

  const updatedLine = await orderLineRepository.update(
    existingLine.id,
    {
      mappedMenuItemId: mappedMenuItem ? mappedMenuItem.id : existingLine.mappedMenuItemId,
      sourceItemName: linePayload.sourceItemName,
      quantity: linePayload.quantity,
      modifiersJson: linePayload.modifiersJson ?? existingLine.modifiersJson,
      preparationNotes: linePayload.preparationNotes ?? existingLine.preparationNotes,
      sourceStatus: 'CHANGED',
      sourceUpdatedAt: payload.sourceOccurredAt,
      sourceVersion: payload.eventVersion ?? null,
      version: { increment: 1 },
    },
    tx,
  );

  const activeTicketLine = await stationTicketLineRepository.findActiveByOrderLine(existingLine.id, tx);
  if (activeTicketLine) {
    const ticket = await stationTicketRepository.findById(activeTicketLine.stationTicketId, tx);
    touchedStations.add(ticket.stationId);

    if (ticket.currentState === 'NEW') {
      await tx.stationTicketLine.update({
        where: { id: activeTicketLine.id },
        data: { routedQuantity: linePayload.quantity },
      });
      await workflowEventRepository.create(tx, {
        stationTicketId: ticket.id,
        inputEventId: inputEvent.id,
        stationId: ticket.stationId,
        eventType: 'CHANGED',
        newState: ticket.currentState,
        reason: 'Order line updated before acceptance.',
        sourceOccurredAt: payload.sourceOccurredAt,
        correlationId,
      });
    } else {
      await workflowEventRepository.create(tx, {
        stationTicketId: ticket.id,
        inputEventId: inputEvent.id,
        stationId: ticket.stationId,
        eventType: 'CHANGED',
        newState: ticket.currentState,
        reason: `Order line updated after ${ticket.currentState.toLowerCase()} — ticket left unchanged.`,
        sourceOccurredAt: payload.sourceOccurredAt,
        correlationId,
      });
    }
  }

  return { barOrderId: barOrder.id, orderLineId: updatedLine.id, unroutedLines, touchedStations };
}

async function handleOrderLineCancelled(tx, { establishment, inputEvent, payload, correlationId }) {
  const { lineCancellation } = payload;
  const touchedStations = new Set();

  const barOrder = await barOrderRepository.findByExternalOrderId(
    establishment.id,
    payload.sourceType,
    lineCancellation.externalOrderId,
    tx,
  );
  if (!barOrder) {
    const err = new ValidationError('ORDER_NOT_FOUND', `Order ${lineCancellation.externalOrderId} has not been received yet.`);
    err.code = 'ORDER_NOT_FOUND';
    throw err;
  }

  const orderLine = await orderLineRepository.findByExternalLineId(barOrder.id, lineCancellation.externalLineId, tx);
  if (!orderLine) {
    const err = new ValidationError('ORDER_LINE_NOT_FOUND', `Line ${lineCancellation.externalLineId} was never received.`);
    err.code = 'ORDER_LINE_NOT_FOUND';
    throw err;
  }

  await orderLineRepository.update(orderLine.id, { isActive: false, sourceStatus: 'CANCELLED' }, tx);

  const activeTicketLine = await stationTicketLineRepository.findActiveByOrderLine(orderLine.id, tx);
  if (activeTicketLine) {
    const ticket = await stationTicketRepository.findById(activeTicketLine.stationTicketId, tx);
    touchedStations.add(ticket.stationId); // <-- NEW

    if (ticket.currentState === 'NEW') {
      await stationTicketLineRepository.remove(activeTicketLine.id, lineCancellation.reason ?? 'LINE_CANCELLED', tx);

      const remaining = await stationTicketLineRepository.listActiveForTicket(ticket.id, tx);
      if (remaining.length === 0) {
        await stationTicketRepository.update(ticket.id, { currentState: 'CANCELLED', cancelledAt: new Date() }, tx);
        await workflowEventRepository.create(tx, {
          stationTicketId: ticket.id,
          inputEventId: inputEvent.id,
          stationId: ticket.stationId,
          eventType: 'CANCELLED',
          previousState: 'NEW',
          newState: 'CANCELLED',
          reason: 'All lines on this ticket were cancelled.',
          sourceOccurredAt: payload.sourceOccurredAt,
          correlationId,
        });
      } else {
        await workflowEventRepository.create(tx, {
          stationTicketId: ticket.id,
          inputEventId: inputEvent.id,
          stationId: ticket.stationId,
          eventType: 'CHANGED',
          newState: ticket.currentState,
          reason: 'A line was removed from this ticket before acceptance.',
          sourceOccurredAt: payload.sourceOccurredAt,
          correlationId,
        });
      }
    } else {
      await workflowEventRepository.create(tx, {
        stationTicketId: ticket.id,
        inputEventId: inputEvent.id,
        stationId: ticket.stationId,
        eventType: 'CHANGED',
        newState: ticket.currentState,
        reason: `Line cancellation received after ${ticket.currentState.toLowerCase()} — ticket left unchanged.`,
        sourceOccurredAt: payload.sourceOccurredAt,
        correlationId,
      });
    }
  }

  return { barOrderId: barOrder.id, touchedStations };
}

async function handleOrderCancelled(tx, { establishment, inputEvent, payload, correlationId }) {
  const { orderCancellation } = payload;
  const touchedStations = new Set();

  const barOrder = await barOrderRepository.findByExternalOrderId(
    establishment.id,
    payload.sourceType,
    orderCancellation.externalOrderId,
    tx,
  );
  if (!barOrder) {
    const err = new ValidationError('ORDER_NOT_FOUND', `Order ${orderCancellation.externalOrderId} has not been received yet.`);
    err.code = 'ORDER_NOT_FOUND';
    throw err;
  }
  if (barOrder.preparationStatus === 'COMPLETE') {
    const err = new ValidationError('ORDER_ALREADY_COMPLETE', 'This order is already complete and cannot be cancelled.');
    err.code = 'ORDER_ALREADY_COMPLETE';
    throw err;
  }

  await barOrderRepository.update(barOrder.id, { sourceStatus: 'CANCELLED', preparationStatus: 'CANCELLED' }, tx);
  await tx.orderLine.updateMany({ where: { barOrderId: barOrder.id, isActive: true }, data: { isActive: false, sourceStatus: 'CANCELLED' } });

  const tickets = await stationTicketRepository.listForOrder(barOrder.id, tx);
  for (const ticket of tickets) {
    if (ticket.currentState !== 'NEW') continue;
    await stationTicketRepository.update(ticket.id, { currentState: 'CANCELLED', cancelledAt: new Date() }, tx);
    touchedStations.add(ticket.stationId);
    await workflowEventRepository.create(tx, {
      stationTicketId: ticket.id,
      inputEventId: inputEvent.id,
      stationId: ticket.stationId,
      eventType: 'CANCELLED',
      previousState: 'NEW',
      newState: 'CANCELLED',
      reason: 'The entire order was cancelled.',
      sourceOccurredAt: payload.sourceOccurredAt,
      correlationId,
    });
  }

  return { barOrderId: barOrder.id, touchedStations };
}

async function createLineAndRoute(tx, { establishment, barOrder, inputEvent, line, correlationId, unroutedLines, touchedStations }) {
  const mappedMenuItem = line.menuItemCode ? await menuItemRepository.findByCode(establishment.id, line.menuItemCode, tx) : null;

  const orderLine = await orderLineRepository.create(
    {
      barOrderId: barOrder.id,
      mappedMenuItemId: mappedMenuItem ? mappedMenuItem.id : null,
      externalLineId: line.externalLineId,
      externalItemId: line.externalItemId ?? null,
      sourceItemName: line.sourceItemName,
      quantity: line.quantity,
      modifiersJson: line.modifiersJson ?? null,
      preparationNotes: line.preparationNotes ?? null,
      sourceCreatedAt: line.sourceCreatedAt ?? barOrder.sourceCreatedAt,
      sourceVersion: line.sourceVersion ?? null,
    },
    tx,
  );

  const route = await routingRuleService.resolveStationForLine(
    { establishmentId: establishment.id, menuItemId: mappedMenuItem ? mappedMenuItem.id : null, menuCategoryId: mappedMenuItem ? mappedMenuItem.menuCategoryId : null },
    tx,
  );

  if (!route) {
    unroutedLines.push({ orderLineId: orderLine.id, externalLineId: line.externalLineId, reason: 'NO_MATCHING_ROUTING_RULE' });
    return orderLine;
  }

  let ticket = await stationTicketRepository.findActiveForOrderAndStation(barOrder.id, route.destinationStationId, tx);
  if (!ticket) {
    ticket = await stationTicketRepository.create(
      { barOrderId: barOrder.id, stationId: route.destinationStationId, correlationId },
      tx,
    );
  }

  await stationTicketLineRepository.create(
    { stationTicketId: ticket.id, orderLineId: orderLine.id, routingRuleId: route.routingRuleId, routedQuantity: line.quantity, correlationId },
    tx,
  );

  await workflowEventRepository.create(tx, {
    stationTicketId: ticket.id,
    inputEventId: inputEvent.id,
    stationId: ticket.stationId,
    eventType: 'AVAILABLE',
    newState: 'NEW',
    sourceOccurredAt: line.sourceCreatedAt ?? barOrder.sourceCreatedAt,
    correlationId,
  });

  touchedStations.add(ticket.stationId);

  return orderLine;
}

const HANDLERS = {
  ORDER_CREATED: handleOrderCreated,
  ORDER_LINE_CHANGED: handleOrderLineChanged,
  ORDER_LINE_CANCELLED: handleOrderLineCancelled,
  ORDER_CANCELLED: handleOrderCancelled,
};

module.exports = inputEventService;