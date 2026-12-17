'use strict';

const prisma = require('../../config/prisma');
const sortFieldRepository = require('./sortField.repository');
const auditEventRepository = require('../events/auditEvent.repository');
const { hub } = require('../../realtime/sse.hub');
const { NotFoundError, ConflictError } = require('../../lib/errors');

function toPublicSortField(field) {
  return {
    id: field.id,
    label: field.label,
    displayOrder: field.displayOrder,
    isActive: field.isActive,
    status: field.currentAssignmentId ? undefined : 'AVAILABLE', // overwritten by callers that join assignment state
  };
}

const sortFieldService = {
  async create(actorEmployeeId, establishmentId, input) {
    return prisma.$transaction(async (tx) => {
      const existing = await sortFieldRepository.findByLabel(establishmentId, input.label, tx);
      if (existing) throw new ConflictError('SORT_FIELD_LABEL_TAKEN', 'A sort field with this label already exists.');

      const field = await sortFieldRepository.create({ establishmentId, label: input.label, displayOrder: input.displayOrder ?? 0 }, tx);

      await auditEventRepository.record(tx, {
        establishmentId, actorEmployeeId, action: 'SORT_FIELD_CREATED',
        affectedEntityType: 'SortField', affectedEntityId: field.id, newValuesJson: input,
      });

      return toPublicSortField(field);
    });
  },

  async list(establishmentId, { activeOnly } = {}) {
    const fields = await sortFieldRepository.list(establishmentId, { activeOnly });
    return { sortFields: fields.map(toPublicSortField) };
  },

  async update(actorEmployeeId, establishmentId, sortFieldId, input) {
    return prisma.$transaction(async (tx) => {
      const existing = await sortFieldRepository.findById(sortFieldId, tx);
      if (!existing || existing.establishmentId !== establishmentId) throw new NotFoundError('SORT_FIELD_NOT_FOUND', 'No such sort field.');

      const updated = await sortFieldRepository.update(sortFieldId, input, tx);

      await auditEventRepository.record(tx, {
        establishmentId, actorEmployeeId, action: 'SORT_FIELD_UPDATED',
        affectedEntityType: 'SortField', affectedEntityId: sortFieldId, newValuesJson: input,
      });

      return toPublicSortField(updated);
    });
  },

  async deactivate(actorEmployeeId, establishmentId, sortFieldId, reason) {
    return prisma.$transaction(async (tx) => {
      const existing = await sortFieldRepository.findById(sortFieldId, tx);
      if (!existing || existing.establishmentId !== establishmentId) throw new NotFoundError('SORT_FIELD_NOT_FOUND', 'No such sort field.');
      if (existing.currentAssignmentId) throw new ConflictError('SORT_FIELD_IN_USE', 'This sort field currently has an active order — clear it first.');
      if (!existing.isActive) throw new ConflictError('SORT_FIELD_ALREADY_INACTIVE', 'This sort field is already inactive.');

      const updated = await sortFieldRepository.update(sortFieldId, { isActive: false }, tx);

      await auditEventRepository.record(tx, {
        establishmentId, actorEmployeeId, action: 'SORT_FIELD_DEACTIVATED',
        affectedEntityType: 'SortField', affectedEntityId: sortFieldId, reason,
      });

      return toPublicSortField(updated);
    });
  },

  /**
   * The waiter-facing status board: every active field, with full
   * order/table/item detail for any field currently carrying an order
   * (ASSIGNED or READY) — the "safety check" list from the spec.
   */
  async getStatusBoard(establishmentId) {
    const fields = await sortFieldRepository.list(establishmentId, { activeOnly: true });

    const board = await Promise.all(
      fields.map(async (field) => {
        if (!field.currentAssignmentId) {
          return { id: field.id, label: field.label, status: 'AVAILABLE', order: null };
        }
        const assignment = await sortFieldRepository.findOpenAssignmentForField(field.id);
        if (!assignment) return { id: field.id, label: field.label, status: 'AVAILABLE', order: null };

        return {
          id: field.id,
          label: field.label,
          status: assignment.readyAt ? 'READY' : 'ASSIGNED',
          order: {
            barOrderId: assignment.barOrderId,
            externalOrderId: assignment.barOrder.externalOrderId,
            tableRef: assignment.barOrder.barTable?.displayName ?? assignment.barOrder.sourceTableReference ?? null,
            items: assignment.barOrder.orderLines
              .filter((l) => l.isActive)
              .map((l) => ({ name: l.sourceItemName, quantity: Number(l.quantity) })),
          },
        };
      }),
    );

    return { sortFields: board };
  },

  async clear(actorEmployeeId, establishmentId, sortFieldId, correlationId) {
    const result = await prisma.$transaction(async (tx) => {
      const field = await sortFieldRepository.findById(sortFieldId, tx);
      if (!field || field.establishmentId !== establishmentId) throw new NotFoundError('SORT_FIELD_NOT_FOUND', 'No such sort field.');
      if (!field.currentAssignmentId) throw new ConflictError('SORT_FIELD_NOT_ASSIGNED', 'This sort field has no active order to clear.');

      const assignment = await tx.sortFieldAssignment.findUnique({ where: { id: field.currentAssignmentId } });
      if (!assignment.readyAt) throw new ConflictError('SORT_FIELD_NOT_READY', 'This order is not ready for delivery yet.');

      await sortFieldRepository.clear(assignment.id, actorEmployeeId, tx);
      await sortFieldRepository.update(sortFieldId, { currentAssignmentId: null }, tx);

      await auditEventRepository.record(tx, {
        establishmentId, actorEmployeeId, action: 'SORT_FIELD_CLEARED',
        affectedEntityType: 'SortField', affectedEntityId: sortFieldId,
        oldValuesJson: { barOrderId: assignment.barOrderId },
      });

      return { label: field.label };
    });

    hub.publishSortFieldUpdate(establishmentId, 'sort-field-changed', { reason: 'SORT_FIELD_CLEARED', sortFieldId }, correlationId);
    return { cleared: true, label: result.label };
  },

  // --- Hooks called from ticket.service.js — not exposed over HTTP ---

  /**
   * Called right after a StationTicket is accepted. If this BarOrder
   * doesn't already have an open assignment, grabs the next available
   * field. If none are free, the accept still succeeds — the caller gets
   * `sortFieldWarning` back so the frontend can surface it, and an audit
   * event records the shortage for a manager to notice.
   */
  async assignSortFieldIfNeeded(tx, establishmentId, barOrderId, actorEmployeeId, correlationId) {
    const existing = await sortFieldRepository.findOpenAssignmentForOrder(barOrderId, tx);
    if (existing) return { sortField: { id: existing.sortField.id, label: existing.sortField.label }, warning: null };

    const field = await sortFieldRepository.findNextAvailable(establishmentId, tx);
    if (!field) {
      await auditEventRepository.record(tx, {
        establishmentId, actorEmployeeId, action: 'SORT_FIELD_UNAVAILABLE',
        affectedEntityType: 'BarOrder', affectedEntityId: barOrderId,
        reason: 'No sort field was free when this order needed one.',
      });
      return { sortField: null, warning: 'No sort field is currently available for this order.' };
    }

    const assignment = await sortFieldRepository.createAssignment(
      { sortFieldId: field.id, barOrderId, correlationId },
      tx,
    );
    await sortFieldRepository.update(field.id, { currentAssignmentId: assignment.id }, tx);

    hub.publishSortFieldUpdate(establishmentId, 'sort-field-changed', { reason: 'SORT_FIELD_ASSIGNED', sortFieldId: field.id }, correlationId);

    return { sortField: { id: field.id, label: field.label }, warning: null };
  },

  /** Called right after completeTicket determines the whole order is done. */
  async markReadyIfAssigned(tx, establishmentId, barOrderId, correlationId) {
    const assignment = await sortFieldRepository.findOpenAssignmentForOrder(barOrderId, tx);
    if (!assignment || assignment.readyAt) return;

    await sortFieldRepository.markReady(assignment.id, tx);
    hub.publishSortFieldUpdate(establishmentId, 'sort-field-changed', { reason: 'SORT_FIELD_READY', sortFieldId: assignment.sortFieldId }, correlationId);
  },

  /** Called from reopenTicket — symmetric with markReadyIfAssigned, since a reopened order is no longer fully finished. Not explicitly covered by the spec; matches the existing reopen-un-completes-the-order behavior. */
  async unmarkReadyIfAssigned(tx, establishmentId, barOrderId, correlationId) {
    const assignment = await sortFieldRepository.findOpenAssignmentForOrder(barOrderId, tx);
    if (!assignment || !assignment.readyAt) return;

    await sortFieldRepository.unmarkReady(assignment.id, tx);
    hub.publishSortFieldUpdate(establishmentId, 'sort-field-changed', { reason: 'SORT_FIELD_UNREADY', sortFieldId: assignment.sortFieldId }, correlationId);
  },

  async getSortFieldForOrder(barOrderId) {
    const assignment = await sortFieldRepository.findOpenAssignmentForOrder(barOrderId);
    return assignment ? { id: assignment.sortField.id, label: assignment.sortField.label } : null;
  },
};

module.exports = sortFieldService;