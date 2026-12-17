'use strict';

const stationRepository = require('../stations/station.repository');
const tabletStationAssignmentRepository = require('../devices/tabletStationAssignment.repository');

const stationSetupService = {
  async getStationSetup(establishmentId, employee, tablet) {
    const stations = await stationRepository.list(establishmentId, { activeOnly: true });
    const currentAssignment = await tabletStationAssignmentRepository.findActiveByTablet(tablet.id);

    return {
      employee: { name: employee.displayName },
      tablet: { id: tablet.id, name: tablet.displayName },
      availableStations: stations.map((s) => ({ id: s.id, type: s.code, name: s.name })),
      selectedStationId: currentAssignment ? currentAssignment.stationId : null,
    };
  },
};

module.exports = stationSetupService;