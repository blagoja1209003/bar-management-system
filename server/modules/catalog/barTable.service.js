'use strict';

const prisma = require('../../config/prisma');
const barTableRepository = require('./barTable.repository');
const auditEventRepository = require('../events/auditEvent.repository');
const { NotFoundError, ConflictError } = require('../../lib/errors');

function toPublicBarTable(t) {
  return { id: t.id, establishmentId: t.establishmentId, code: t.code, displayName: t.displayName, isActive: t.isActive, notes: t.notes };
}

const barTableService = {
  async create(actorEmployeeId, establishmentId, input) {
    return prisma.$transaction(async (tx) => {
      const existing = await barTableRepository.findByCode(establishmentId, input.code, tx);
      if (existing) throw new ConflictError('BAR_TABLE_CODE_TAKEN', 'A table with this code already exists.');

      const barTable = await barTableRepository.create({ establishmentId, ...input }, tx);
      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId,
        action: 'BAR_TABLE_CREATED',
        affectedEntityType: 'BarTable',
        affectedEntityId: barTable.id,
        newValuesJson: input,
      });
      return toPublicBarTable(barTable);
    });
  },

  async get(establishmentId, barTableId) {
    const barTable = await barTableRepository.findById(barTableId);
    if (!barTable || barTable.establishmentId !== establishmentId) throw new NotFoundError('BAR_TABLE_NOT_FOUND', 'No such table.');
    return toPublicBarTable(barTable);
  },

  async list(establishmentId, { activeOnly } = {}) {
    const barTables = await barTableRepository.list(establishmentId, { activeOnly });
    return { barTables: barTables.map(toPublicBarTable) };
  },

  async update(actorEmployeeId, establishmentId, barTableId, input) {
    return prisma.$transaction(async (tx) => {
      const existing = await barTableRepository.findById(barTableId, tx);
      if (!existing || existing.establishmentId !== establishmentId) throw new NotFoundError('BAR_TABLE_NOT_FOUND', 'No such table.');

      const updated = await barTableRepository.update(barTableId, input, tx);
      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId,
        action: 'BAR_TABLE_UPDATED',
        affectedEntityType: 'BarTable',
        affectedEntityId: barTableId,
        oldValuesJson: { displayName: existing.displayName, notes: existing.notes },
        newValuesJson: input,
      });
      return toPublicBarTable(updated);
    });
  },

  async deactivate(actorEmployeeId, establishmentId, barTableId, reason) {
    return prisma.$transaction(async (tx) => {
      const existing = await barTableRepository.findById(barTableId, tx);
      if (!existing || existing.establishmentId !== establishmentId) throw new NotFoundError('BAR_TABLE_NOT_FOUND', 'No such table.');
      if (!existing.isActive) throw new ConflictError('BAR_TABLE_ALREADY_INACTIVE', 'This table is already inactive.');

      const updated = await barTableRepository.update(barTableId, { isActive: false }, tx);
      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId,
        action: 'BAR_TABLE_DEACTIVATED',
        affectedEntityType: 'BarTable',
        affectedEntityId: barTableId,
        reason,
      });
      return toPublicBarTable(updated);
    });
  },
};

module.exports = barTableService;