import {
  tabletApiRequest,
} from './tablets';
import { apiRequest } from './http';

/**
 * @typedef {Object} Station
 * @property {string} id
 * @property {string} code
 * @property {string} type
 * @property {string} name
 * @property {string|null} description
 * @property {number} displayOrder
 * @property {boolean} isActive
 */

function toStation(station) {
  return {
    id: station.id,
    code: station.code,
    type: station.code,
    name: station.name,
    description: station.description ?? null,
    displayOrder: station.displayOrder,
    isActive: station.isActive,
  };
}

/**
 * GET /api/stations
 * Loads stations for manager lists and routing-rule selectors.
 *
 * @param {{activeOnly?: boolean}} options
 * @returns {Promise<Station[]>}
 */
export async function loadStations({
  activeOnly = true,
} = {}) {
  const response = await apiRequest(
    `/api/stations?activeOnly=${activeOnly}`,
  );

  return response.stations.map(toStation);
}

export async function loadStation(stationId) {
  const response = await apiRequest(
    `/api/stations/${encodeURIComponent(stationId)}`,
  );

  return toStation(response);
}

export async function updateStation({
  stationId,
  name,
  description,
  displayOrder,
}) {
  const response = await apiRequest(
    `/api/stations/${encodeURIComponent(stationId)}`,
    {
      method: 'PATCH',
      body: {
        name: name.trim(),
        description: description.trim(),
        displayOrder: Number(displayOrder),
      },
    },
  );

  return toStation(response);
}

export async function deactivateStation({
  stationId,
  reason,
}) {
  const response = await apiRequest(
    `/api/stations/${encodeURIComponent(stationId)}/deactivate`,
    {
      method: 'PATCH',
      body: { reason: reason.trim() },
    },
  );

  return toStation(response);
}

/**
 * POST /api/stations
 * Request: { code, name, description?, displayOrder? }
 * Response: the newly created Station.
 *
 * @param {{code: string, name: string, description?: string, displayOrder?: number}} input
 * @returns {Promise<Station>}
 */
export async function createStation({
  code,
  name,
  description,
  displayOrder = 0,
}) {
  const response = await apiRequest(
    '/api/stations',
    {
      method: 'POST',
      body: {
        code: code.trim(),
        name: name.trim(),
        description:
          description?.trim() || undefined,
        displayOrder,
      },
    },
  );

  return toStation(response);
}

export async function assignTabletStation({
  stationId,
}) {
  await tabletApiRequest(
    '/api/tablet-assignments',
    {
      method: 'POST',
      body: {
        stationId,
      },
    },
  );
}

export async function loadStationSetup() {
  const response=await tabletApiRequest(
  '/api/worker/station-setup',
);

  return {
    employee: {
      name: response.employee.name,
    },

    tablet: {
      name: response.tablet.name,
    },

    availableStations:
      response.availableStations.map(
        (station) => ({
          id: station.id,
          type: station.type,
          name: station.name,
        }),
      ),

    selectedStationId:
      response.selectedStationId ?? null,
  };
}
