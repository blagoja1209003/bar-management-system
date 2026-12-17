'use strict';

const workflowEventRepository = require('../events/workflowEvent.repository');
const stationTicketRepository = require('../orders/stationTicket.repository');
const tabletRepository = require('../devices/tablet.repository');
const { NotFoundError } = require('../../lib/errors');

function toPublicWorkflowEvent(e) {
  return {
    id: e.id,
    stationTicketId: e.stationTicketId,
    inputEventId: e.inputEventId,
    employeeId: e.employeeId,
    workSessionId: e.workSessionId,
    tabletId: e.tabletId,
    stationId: e.stationId,
    causationEventId: e.causationEventId,
    eventType: e.eventType,
    identityMethod: e.identityMethod,
    previousState: e.previousState,
    newState: e.newState,
    reason: e.reason,
    metadataJson: e.metadataJson,
    occurredAt: e.occurredAt,
    sourceOccurredAt: e.sourceOccurredAt,
    correlationId: e.correlationId,
  };
}

const workflowEventService = {
  /** The full AVAILABLE -> ACCEPTED -> ... -> COMPLETED timeline for one ticket. */
  async listWorkflowEventsForTicket(establishmentId, stationTicketId, { skip, take } = {}) {
    const ticket = await stationTicketRepository.findById(stationTicketId);
    if (!ticket) throw new NotFoundError('TICKET_NOT_FOUND', 'No such station ticket.');
    const events = await workflowEventRepository.listForTicket(stationTicketId, { skip, take });
    return { events: events.map(toPublicWorkflowEvent) };
  },

  /** Device-to-order recovery: everything a tablet touched, for investigating what happened on a specific device. */
  async listWorkflowEventsByTablet(establishmentId, tabletId, { skip, take, since } = {}) {
    const tablet = await tabletRepository.findById(tabletId);
    if (!tablet || tablet.establishmentId !== establishmentId) throw new NotFoundError('TABLET_NOT_FOUND', 'No such tablet.');
    const events = await workflowEventRepository.listByTablet(tabletId, { skip, take, since });
    return { events: events.map(toPublicWorkflowEvent) };
  },

  async getWorkflowEvent(establishmentId, workflowEventId) {
    const event = await workflowEventRepository.findById(workflowEventId);
    if (!event) throw new NotFoundError('WORKFLOW_EVENT_NOT_FOUND', 'No such workflow event.');
    return toPublicWorkflowEvent(event);
  },
};

module.exports = workflowEventService;