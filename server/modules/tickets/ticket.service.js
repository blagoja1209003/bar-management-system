'use strict';

const prisma = require('../../config/prisma');
const stationTicketRepository = require('../orders/stationTicket.repository');
const ticketResponsibilityRepository = require('./ticketResponsibility.repository');
const workflowEventRepository = require('../events/workflowEvent.repository');
const auditEventRepository = require('../events/auditEvent.repository');
const barOrderRepository = require('../orders/barOrder.repository');
const workSessionRepository = require('../devices/workSession.repository');
const tabletStationAssignmentRepository = require('../devices/tabletStationAssignment.repository');
const stationRepository = require('../stations/station.repository');
const sortFieldService = require('../sortFields/sortField.service');
const { NotFoundError, ConflictError, ForbiddenError } = require('../../lib/errors');
const { hub } = require('../../realtime/sse.hub');

function toPublicTicket(ticket) {
  return {
    id: ticket.id,
    barOrderId: ticket.barOrderId,
    stationId: ticket.stationId,
    currentResponsibilityId: ticket.currentResponsibilityId,
    currentState: ticket.currentState,
    stationAvailableAt: ticket.stationAvailableAt,
    firstAcceptedAt: ticket.firstAcceptedAt,
    completedAt: ticket.completedAt,
    lastReopenedAt: ticket.lastReopenedAt,
    version: ticket.version,
    lines: (ticket.stationTicketLines || []).map((l) => ({
      id: l.id,
      orderLineId: l.orderLineId,
      routedQuantity: l.routedQuantity,
      sourceItemName: l.orderLine?.sourceItemName,
      modifiersJson: l.orderLine?.modifiersJson,
      preparationNotes: l.orderLine?.preparationNotes,
    })),
  };
}

async function requireOpenSession(establishmentId, employeeId, tx) {
  const session = await workSessionRepository.findOpenByEmployee(employeeId, tx);
  if (!session || session.establishmentId !== establishmentId) {
    throw new ForbiddenError('NOT_ON_SHIFT', 'This employee does not have an open work session.');
  }
  return session;
}

const ticketService = {
  async getStationQueue(establishmentId, stationId) {
    const tickets = await stationTicketRepository.getQueue(stationId);
    return { tickets: tickets.map(toPublicTicket) };
  },

  async getNextPreview(establishmentId, stationId) {
    const ticket = await stationTicketRepository.getHeadOfQueue(stationId);
    if (!ticket) throw new NotFoundError('NO_AVAILABLE_TICKETS', 'There is no work waiting at this station.');
    return toPublicTicket(ticket);
  },

  /**
   * Includes the assigned sort field (if any) so a bartender re-checking
   * an already-accepted ticket still sees "Sort Field: 4" — not just the
   * moment they first accept it.
   */
  async getTicket(establishmentId, stationTicketId) {
    const ticket = await stationTicketRepository.findByIdWithLines(stationTicketId);
    if (!ticket) throw new NotFoundError('TICKET_NOT_FOUND', 'No such station ticket.');
    const sortField = await sortFieldService.getSortFieldForOrder(ticket.barOrderId);
    return { ...toPublicTicket(ticket), sortField };
  },

  async acceptNext(establishmentId, stationId, { expectedTicketId, expectedVersion, actingEmployeeId, tabletId }, correlationId) {
    const result = await prisma.$transaction(async (tx) => {
      const session = await requireOpenSession(establishmentId, actingEmployeeId, tx);

      const assignment = await tabletStationAssignmentRepository.findActiveByTablet(tabletId, tx);
      const isDefaultWorker = assignment && assignment.defaultEmployeeId === actingEmployeeId;
      const identityMethod = isDefaultWorker ? 'DEFAULT_WORKER' : 'QUICK_SWITCH_NO_CREDENTIAL';

      const updated = await stationTicketRepository.casUpdate(
        expectedTicketId,
        { expectedVersion, fromStates: ['NEW'] },
        { currentState: 'ACCEPTED', firstAcceptedAt: new Date() },
        tx,
      );

      if (!updated) {
        const currentTicket = await stationTicketRepository.findById(expectedTicketId, tx);
        if (!currentTicket) {
          throw new ConflictError('TICKET_NOT_FOUND', 'This order no longer exists.');
        }
        if (currentTicket.currentState === 'ACCEPTED' || currentTicket.currentState === 'COMPLETED') {
          throw new ConflictError('ALREADY_ACCEPTED', 'This order was already accepted by another worker.');
        }
        if (currentTicket.currentState === 'CANCELLED') {
          throw new ConflictError('TICKET_CANCELLED', 'This order was cancelled.');
        }
        throw new ConflictError('STALE_QUEUE', "This order's details changed — reload and try again.");
      }

      const startEvent = await workflowEventRepository.create(tx, {
        stationTicketId: updated.id,
        employeeId: actingEmployeeId,
        workSessionId: session.id,
        tabletId,
        stationId,
        eventType: 'ACCEPTED',
        identityMethod,
        previousState: 'NEW',
        newState: 'ACCEPTED',
        correlationId,
      });

      const responsibility = await ticketResponsibilityRepository.create(
        {
          stationTicketId: updated.id,
          employeeId: actingEmployeeId,
          workSessionId: session.id,
          tabletId,
          assignmentType: 'ACCEPTANCE',
          identityMethod,
          startWorkflowEventId: startEvent.id,
          correlationId,
        },
        tx,
      );

      const withResponsibility = await stationTicketRepository.casUpdate(
        updated.id,
        { expectedVersion: updated.version, fromStates: ['ACCEPTED'] },
        { currentResponsibilityId: responsibility.id },
        tx,
      );

      // Sort-field assignment: only happens once per order, on whichever
      // ticket gets accepted first — assignSortFieldIfNeeded is a no-op
      // if this order already has an open assignment.
      const sortFieldResult = await sortFieldService.assignSortFieldIfNeeded(
        tx, establishmentId, updated.barOrderId, actingEmployeeId, correlationId,
      );

      const nextTicket = await stationTicketRepository.getHeadOfQueue(stationId, tx);

      return {
        acceptedTicket: toPublicTicket(withResponsibility),
        responsibility: { id: responsibility.id, employeeId: actingEmployeeId, identityMethod },
        nextTicket: nextTicket ? toPublicTicket(nextTicket) : null,
        sortField: sortFieldResult.sortField,
        sortFieldWarning: sortFieldResult.warning,
      };
    });

    hub.publish(stationId, establishmentId, 'operations-changed', {
      reason: 'TICKET_ACCEPTED',
      queueRevision: (await stationRepository.findById(stationId)).queueRevision,
    }, correlationId);

    return result;
  },

  /** Bypass path — accept a specific ticket regardless of queue order. */
  async acceptSpecific(establishmentId, stationId, stationTicketId, { expectedVersion, actingEmployeeId, tabletId }, correlationId) {
    const result = await prisma.$transaction(async (tx) => {
      const session = await requireOpenSession(establishmentId, actingEmployeeId, tx);

      const existing = await stationTicketRepository.findById(stationTicketId, tx);
      if (!existing || existing.stationId !== stationId) throw new NotFoundError('TICKET_NOT_FOUND', 'No such station ticket.');

      const assignment = await tabletStationAssignmentRepository.findActiveByTablet(tabletId, tx);
      const isDefaultWorker = assignment && assignment.defaultEmployeeId === actingEmployeeId;
      const identityMethod = isDefaultWorker ? 'DEFAULT_WORKER' : 'QUICK_SWITCH_NO_CREDENTIAL';

      const updated = await stationTicketRepository.casUpdate(
        stationTicketId,
        { expectedVersion, fromStates: ['NEW'] },
        { currentState: 'ACCEPTED', firstAcceptedAt: new Date() },
        tx,
      );
      if (!updated) {
        const currentTicket = await stationTicketRepository.findById(stationTicketId, tx);
        if (!currentTicket) {
          throw new ConflictError('TICKET_NOT_FOUND', 'This order no longer exists.');
        }
        if (currentTicket.currentState === 'ACCEPTED' || currentTicket.currentState === 'COMPLETED') {
          throw new ConflictError('ALREADY_ACCEPTED', 'This order was already accepted by another worker.');
        }
        if (currentTicket.currentState === 'CANCELLED') {
          throw new ConflictError('TICKET_CANCELLED', 'This order was cancelled.');
        }
        throw new ConflictError('VERSION_CONFLICT', "This order's details changed — reload and try again.");
      }

      const startEvent = await workflowEventRepository.create(tx, {
        stationTicketId: updated.id,
        employeeId: actingEmployeeId,
        workSessionId: session.id,
        tabletId,
        stationId,
        eventType: 'ACCEPTED',
        identityMethod,
        previousState: 'NEW',
        newState: 'ACCEPTED',
        correlationId,
      });

      const responsibility = await ticketResponsibilityRepository.create(
        {
          stationTicketId: updated.id,
          employeeId: actingEmployeeId,
          workSessionId: session.id,
          tabletId,
          assignmentType: 'ACCEPTANCE',
          identityMethod,
          startWorkflowEventId: startEvent.id,
          correlationId,
        },
        tx,
      );

      const final = await stationTicketRepository.casUpdate(
        updated.id,
        { expectedVersion: updated.version, fromStates: ['ACCEPTED'] },
        { currentResponsibilityId: responsibility.id },
        tx,
      );

      const sortFieldResult = await sortFieldService.assignSortFieldIfNeeded(
        tx, establishmentId, updated.barOrderId, actingEmployeeId, correlationId,
      );

      return {
        acceptedTicket: toPublicTicket(final),
        responsibility: { id: responsibility.id, employeeId: actingEmployeeId, identityMethod },
        sortField: sortFieldResult.sortField,
        sortFieldWarning: sortFieldResult.warning,
      };
    });

    hub.publish(stationId, establishmentId, 'operations-changed', {
      reason: 'TICKET_ACCEPTED',
      queueRevision: (await stationRepository.findById(stationId)).queueRevision,
    }, correlationId);

    return result;
  },

  /** "Finish as [responsible employee]". */
  async completeTicket(establishmentId, stationTicketId, { expectedVersion, actingEmployeeId, tabletId }, correlationId) {
    const ticket = await prisma.$transaction(async (tx) => {
      const existingTicket = await stationTicketRepository.findById(stationTicketId, tx);
      if (!existingTicket) throw new NotFoundError('TICKET_NOT_FOUND', 'No such station ticket.');

      const responsibility = await ticketResponsibilityRepository.findOpenForTicket(stationTicketId, tx);
      if (!responsibility) throw new ConflictError('NOT_ACCEPTED', 'This ticket has not been accepted.');
      if (responsibility.employeeId !== actingEmployeeId) {
        throw new ForbiddenError('NOT_RESPONSIBLE', 'Only the employee currently responsible for this ticket may complete it.');
      }

      const session = await workSessionRepository.findById(responsibility.workSessionId, tx);
      if (!session || session.endedAt) {
        throw new ConflictError('WORK_SESSION_NOT_OPEN', 'The responsible employee is no longer on shift.');
      }

      const updated = await stationTicketRepository.casUpdate(
        stationTicketId,
        { expectedVersion, fromStates: ['ACCEPTED'] },
        { currentState: 'COMPLETED', completedAt: new Date() },
        tx,
      );
      if (!updated) throw new ConflictError('VERSION_CONFLICT', 'This ticket has already changed — reload and try again.');

      const completeEvent = await workflowEventRepository.create(tx, {
        stationTicketId: updated.id,
        employeeId: actingEmployeeId,
        workSessionId: session.id,
        tabletId,
        stationId: updated.stationId,
        eventType: 'COMPLETED',
        previousState: 'ACCEPTED',
        newState: 'COMPLETED',
        correlationId,
      });

      await ticketResponsibilityRepository.close(responsibility.id, completeEvent.id, tx);

      const siblingTickets = await stationTicketRepository.listForOrder(updated.barOrderId, tx);
      const requiredTickets = siblingTickets.filter((t) => t.isRequired);
      const allRequiredComplete = requiredTickets.every((t) =>
        t.id === updated.id ? true : t.currentState === 'COMPLETED',
      );
      if (allRequiredComplete) {
        await barOrderRepository.update(updated.barOrderId, { preparationStatus: 'COMPLETE', completedAt: new Date() }, tx);
        // Every ticket on the order is done — the whole order can now be
        // marked READY FOR DELIVERY in its assigned sort field.
        await sortFieldService.markReadyIfAssigned(tx, establishmentId, updated.barOrderId, correlationId);
      }

      return toPublicTicket(updated);
    });

    hub.publish(ticket.stationId, establishmentId, 'operations-changed', { reason: 'TICKET_COMPLETED', queueRevision: null }, correlationId);

    return ticket;
  },

  /** Permitted managers only. */
  async reopenTicket(establishmentId, stationTicketId, { expectedVersion, reason, actingAdminId }, correlationId) {
    const ticket = await prisma.$transaction(async (tx) => {
      const existingTicket = await stationTicketRepository.findById(stationTicketId, tx);
      if (!existingTicket) throw new NotFoundError('TICKET_NOT_FOUND', 'No such station ticket.');

      const updated = await stationTicketRepository.casUpdate(
        stationTicketId,
        { expectedVersion, fromStates: ['COMPLETED'] },
        { currentState: 'ACCEPTED', lastReopenedAt: new Date() },
        tx,
      );
      if (!updated) throw new ConflictError('VERSION_CONFLICT', 'This ticket has already changed — reload and try again.');

      const lastResponsibility = await ticketResponsibilityRepository.findMostRecentForTicket(stationTicketId, tx);
      let finalTicket = updated;
      if (lastResponsibility) {
        await ticketResponsibilityRepository.reopen(lastResponsibility.id, tx);
        finalTicket = await stationTicketRepository.casUpdate(
          updated.id,
          { expectedVersion: updated.version, fromStates: ['ACCEPTED'] },
          { currentResponsibilityId: lastResponsibility.id },
          tx,
        );
      }

      await workflowEventRepository.create(tx, {
        stationTicketId: finalTicket.id,
        employeeId: actingAdminId,
        stationId: finalTicket.stationId,
        eventType: 'REOPENED',
        previousState: 'COMPLETED',
        newState: 'ACCEPTED',
        reason,
        correlationId,
      });

      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId: actingAdminId,
        action: 'TICKET_REOPENED',
        affectedEntityType: 'StationTicket',
        affectedEntityId: stationTicketId,
        reason,
      });

      const barOrder = await barOrderRepository.findById(finalTicket.barOrderId, tx);
      if (barOrder.preparationStatus === 'COMPLETE') {
        await barOrderRepository.update(finalTicket.barOrderId, { preparationStatus: 'IN_PROGRESS', completedAt: null }, tx);
        // The order is no longer fully finished — undo READY FOR DELIVERY
        // on its sort field, if it had reached that state.
        await sortFieldService.unmarkReadyIfAssigned(tx, establishmentId, finalTicket.barOrderId, correlationId);
      }

      const queueRevision = await stationRepository.bumpRevision(finalTicket.stationId, tx);

      return { ...toPublicTicket(finalTicket), queueRevision };
    });

    hub.publish(ticket.stationId, establishmentId, 'operations-changed', { reason: 'TICKET_REOPENED', queueRevision: ticket.queueRevision }, correlationId);

    return ticket;
  },

  /** Permitted managers only. */
  async reassignTicket(establishmentId, stationTicketId, { newEmployeeId, reason, actingAdminId }, correlationId) {
    const ticket = await prisma.$transaction(async (tx) => {
      const existingTicket = await stationTicketRepository.findById(stationTicketId, tx);
      if (!existingTicket) throw new NotFoundError('TICKET_NOT_FOUND', 'No such station ticket.');
      if (existingTicket.currentState !== 'ACCEPTED') {
        throw new ConflictError('NOT_REASSIGNABLE', 'Only an accepted, not-yet-completed ticket can be reassigned.');
      }

      const currentResponsibility = await ticketResponsibilityRepository.findOpenForTicket(stationTicketId, tx);
      if (!currentResponsibility) throw new ConflictError('NOT_ACCEPTED', 'This ticket has not been accepted.');

      const newEmployeeSession = await workSessionRepository.findOpenByEmployee(newEmployeeId, tx);
      if (!newEmployeeSession || newEmployeeSession.establishmentId !== establishmentId) {
        throw new ConflictError('EMPLOYEE_NOT_ON_SHIFT', 'The new employee does not have an open work session.');
      }

      const startEvent = await workflowEventRepository.create(tx, {
        stationTicketId,
        employeeId: newEmployeeId,
        workSessionId: newEmployeeSession.id,
        stationId: existingTicket.stationId,
        eventType: 'REASSIGNED',
        identityMethod: 'MANAGER_REASSIGNMENT',
        newState: existingTicket.currentState,
        reason,
        correlationId,
      });

      await ticketResponsibilityRepository.close(currentResponsibility.id, startEvent.id, tx);

      const newResponsibility = await ticketResponsibilityRepository.create(
        {
          stationTicketId,
          employeeId: newEmployeeId,
          workSessionId: newEmployeeSession.id,
          assignedByEmployeeId: actingAdminId,
          assignmentType: 'MANAGER_REASSIGNMENT',
          identityMethod: 'MANAGER_REASSIGNMENT',
          reason,
          startWorkflowEventId: startEvent.id,
          correlationId,
        },
        tx,
      );

      const updated = await stationTicketRepository.casUpdate(
        stationTicketId,
        { expectedVersion: existingTicket.version, fromStates: ['ACCEPTED'] },
        { currentResponsibilityId: newResponsibility.id },
        tx,
      );
      if (!updated) throw new ConflictError('VERSION_CONFLICT', 'This ticket has already changed — reload and try again.');

      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId: actingAdminId,
        action: 'TICKET_REASSIGNED',
        affectedEntityType: 'StationTicket',
        affectedEntityId: stationTicketId,
        oldValuesJson: { employeeId: currentResponsibility.employeeId },
        newValuesJson: { employeeId: newEmployeeId },
        reason,
      });

      const queueRevision = await stationRepository.bumpRevision(existingTicket.stationId, tx);

      return { ...toPublicTicket(updated), queueRevision };
    });

    hub.publish(ticket.stationId, establishmentId, 'operations-changed', { reason: 'TICKET_REASSIGNED', queueRevision: ticket.queueRevision }, correlationId);

    return ticket;
  },
};

module.exports = ticketService;