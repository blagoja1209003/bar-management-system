'use strict';

const auditEventRepository = require('../events/auditEvent.repository');
const { NotFoundError } = require('../../lib/errors');

function toPublicAuditEvent(e) {
  return {
    id: e.id,
    establishmentId: e.establishmentId,
    actorEmployeeId: e.actorEmployeeId,
    action: e.action,
    affectedEntityType: e.affectedEntityType,
    affectedEntityId: e.affectedEntityId,
    oldValuesJson: e.oldValuesJson,
    newValuesJson: e.newValuesJson,
    reason: e.reason,
    occurredAt: e.occurredAt,
    correlationId: e.correlationId,
  };
}

const auditEventService = {
  async listAuditEvents(establishmentId, filters, { skip, take } = {}) {
    const [events, total] = await Promise.all([
      auditEventRepository.list(establishmentId, { ...filters, skip, take }),
      auditEventRepository.count(establishmentId, filters),
    ]);
    return { events: events.map(toPublicAuditEvent), total };
  },

  async getAuditEvent(establishmentId, auditEventId) {
    const event = await auditEventRepository.findById(auditEventId);
    if (!event || event.establishmentId !== establishmentId) throw new NotFoundError('AUDIT_EVENT_NOT_FOUND', 'No such audit event.');
    return toPublicAuditEvent(event);
  },
};

module.exports = auditEventService;