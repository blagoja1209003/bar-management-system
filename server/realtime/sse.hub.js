'use strict';

const HEARTBEAT_INTERVAL_MS = 15_000;

const subscribersByStation = new Map();
const subscribersByEstablishment = new Map();
const subscribersBySortFields = new Map();

function subscribeToSet(map, key, res) {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(res);

  const heartbeat = setInterval(() => res.write(':heartbeat\n\n'), HEARTBEAT_INTERVAL_MS);
  const cleanup = () => {
    clearInterval(heartbeat);
    const set = map.get(key);
    if (set) {
      set.delete(res);
      if (set.size === 0) map.delete(key);
    }
  };
  res.on('close', cleanup);
  res.on('error', cleanup);
}

function openStream(res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write(':ok\n\n');
}

function subscribe(stationId, res) {
  openStream(res);
  subscribeToSet(subscribersByStation, stationId, res);
}

function subscribeEstablishment(establishmentId, res) {
  openStream(res);
  subscribeToSet(subscribersByEstablishment, establishmentId, res);
}
function subscribeSortFields(establishmentId, res) {
  openStream(res);
  subscribeToSet(subscribersBySortFields, establishmentId, res);
}

/**
 * Broadcasts to a station's worker subscribers AND that station's
 * establishment-wide management subscribers, with the same frame. The
 * PDF: "Management does not suppress worker command revisions... every
 * relevant event refreshes loadManagementLiveView()" — management gets
 * every station's events, not a filtered subset.
 */
function publish(stationId, establishmentId, type, { reason, queueRevision }, correlationId) {
  const message = {
    eventId: require('../lib/ids').uuid(),
    type,
    reason,
    stationId,
    queueRevision,
  };
  const serialized = `event: ${type}\ndata: ${JSON.stringify(message)}\n\n`;

  if (stationId) {
    const stationSet = subscribersByStation.get(stationId);
    if (stationSet) for (const res of stationSet) res.write(serialized);
  }

  const establishmentSet = subscribersByEstablishment.get(establishmentId);
  if (establishmentSet) for (const res of establishmentSet) res.write(serialized);
}

function subscriberCount() {
  let total = 0;
  for (const set of subscribersByStation.values()) total += set.size;
  for (const set of subscribersByEstablishment.values()) total += set.size;
  for (const set of subscribersBySortFields.values()) total += set.size;
  return total;
}

function publishSortFieldUpdate(establishmentId, type, { reason, sortFieldId }, correlationId) {
  const set = subscribersBySortFields.get(establishmentId);
  if (!set || set.size === 0) return;

  const message = { eventId: require('../lib/ids').uuid(), type, reason, sortFieldId };
  const serialized = `event: ${type}\ndata: ${JSON.stringify(message)}\n\n`;
  for (const res of set) res.write(serialized);
}

const hub = { subscribe, subscribeEstablishment, subscribeSortFields, publish, publishSortFieldUpdate, subscriberCount };

module.exports = { hub, subscribersByStation, subscribersByEstablishment, subscribersBySortFields };