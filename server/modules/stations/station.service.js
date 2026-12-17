'use strict';

const prisma = require('../../config/prisma');
const stationRepository = require('./station.repository');
const auditEventRepository = require('../events/auditEvent.repository');
const { NotFoundError, ConflictError } = require('../../lib/errors');

function toPublicStation(station) {
  return {
    id: station.id,
    establishmentId: station.establishmentId,
    code: station.code,
    name: station.name,
    description: station.description,
    displayOrder: station.displayOrder,
    isActive: station.isActive,
  };
}

const stationService = {
  async createStation(actorEmployeeId, establishmentId, input) {
    return prisma.$transaction(async (tx) => {
      const existing = await stationRepository.findByCode(establishmentId, input.code, tx);
      if (existing) {
        throw new ConflictError('STATION_CODE_TAKEN', 'A station with this code already exists.');
      }

      const station = await stationRepository.create({ establishmentId, ...input }, tx);

      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId,
        action: 'STATION_CREATED',
        affectedEntityType: 'Station',
        affectedEntityId: station.id,
        newValuesJson: input,
      });

      return toPublicStation(station);
    });
  },

  async getStation(establishmentId, stationId) {
    const station = await stationRepository.findById(stationId);
    if (!station || station.establishmentId !== establishmentId) {
      throw new NotFoundError('STATION_NOT_FOUND', 'No such station.');
    }
    return toPublicStation(station);
  },

  async listStations(establishmentId, { activeOnly } = {}) {
    const stations = await stationRepository.list(establishmentId, { activeOnly });
    return { stations: stations.map(toPublicStation) };
  },

  async updateStation(actorEmployeeId, establishmentId, stationId, input) {
    return prisma.$transaction(async (tx) => {
      const existing = await stationRepository.findById(stationId, tx);
      if (!existing || existing.establishmentId !== establishmentId) {
        throw new NotFoundError('STATION_NOT_FOUND', 'No such station.');
      }

      const updated = await stationRepository.update(stationId, input, tx);

      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId,
        action: 'STATION_UPDATED',
        affectedEntityType: 'Station',
        affectedEntityId: stationId,
        oldValuesJson: { name: existing.name, description: existing.description, displayOrder: existing.displayOrder },
        newValuesJson: input,
      });

      return toPublicStation(updated);
    });
  },

  /** Refuses to deactivate a station while any active routing rule still targets it — that guard is what makes Station depend on RoutingRule existing (Phase 6, not Phase 5). */
  async deactivateStation(actorEmployeeId, establishmentId, stationId, reason) {
    return prisma.$transaction(async (tx) => {
      const existing = await stationRepository.findById(stationId, tx);
      if (!existing || existing.establishmentId !== establishmentId) {
        throw new NotFoundError('STATION_NOT_FOUND', 'No such station.');
      }
      if (!existing.isActive) {
        throw new ConflictError('STATION_ALREADY_INACTIVE', 'This station is already inactive.');
      }

      const activeRuleCount = await tx.routingRule.count({
        where: { destinationStationId: stationId, isActive: true },
      });
      if (activeRuleCount > 0) {
        throw new ConflictError(
          'STATION_HAS_ACTIVE_ROUTING_RULES',
          'Deactivate or reassign every routing rule that targets this station first.',
        );
      }

      const updated = await stationRepository.update(stationId, { isActive: false }, tx);

      await auditEventRepository.record(tx, {
        establishmentId,
        actorEmployeeId,
        action: 'STATION_DEACTIVATED',
        affectedEntityType: 'Station',
        affectedEntityId: stationId,
        reason,
      });

      return toPublicStation(updated);
    });
  },
};

module.exports = stationService;