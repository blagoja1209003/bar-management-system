'use strict';

/**
 * Posts synthetic order traffic to /api/input-events using the internal
 * canonical contract (not the POS-specific /api/pos/orders adapter).
 * establishmentId is no longer sent — it's derived server-side from the
 * ADMIN_TOKEN's employee record.
 *
 * Usage:
 *   BASE_URL=http://localhost:3000 ADMIN_TOKEN=<jwt> \
 *     node src/simulator/posSimulator.js <scenario>
 *
 * Scenarios: basic-order | duplicate | out-of-order | cancel-line | cancel-order
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN;

async function post(body) {
  const res = await fetch(`${BASE_URL}/api/input-events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ADMIN_TOKEN}` },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  console.log(res.status, JSON.stringify(json, null, 2));
  return json;
}

function envelope(overrides) {
  return {
    sourceType: 'SIMULATOR',
    idempotencyKey: overrides.idempotencyKey || cryptoRandom(),
    sourceOccurredAt: new Date().toISOString(),
    ...overrides,
  };
}

function cryptoRandom() {
  return `sim-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function scenarioBasicOrder() {
  const externalOrderId = `order-${Date.now()}`;
  await post(
    envelope({
      eventType: 'ORDER_CREATED',
      order: {
        externalOrderId,
        sourceCreatedAt: new Date().toISOString(),
        sourceStatus: 'OPEN',
        lines: [
          { externalLineId: 'line-1', menuItemCode: 'ESPRESSO', sourceItemName: 'Espresso', quantity: 1 },
          { externalLineId: 'line-2', menuItemCode: 'MOJITO', sourceItemName: 'Mojito', quantity: 2 },
        ],
      },
    }),
  );
  return externalOrderId;
}

async function scenarioDuplicate() {
  const key = cryptoRandom();
  const body = envelope({
    idempotencyKey: key,
    eventType: 'ORDER_CREATED',
    order: {
      externalOrderId: `order-${Date.now()}`,
      sourceCreatedAt: new Date().toISOString(),
      sourceStatus: 'OPEN',
      lines: [{ externalLineId: 'line-1', menuItemCode: 'ESPRESSO', sourceItemName: 'Espresso', quantity: 1 }],
    },
  });
  await post(body); // first send: processed
  await post(body); // second send, same key: replayed
}

async function scenarioOutOfOrder() {
  await post(
    envelope({
      eventType: 'ORDER_LINE_CHANGED',
      orderLine: {
        externalOrderId: `never-sent-${Date.now()}`,
        externalLineId: 'line-1',
        sourceItemName: 'Espresso',
        quantity: 2,
      },
    }),
  );
}

async function scenarioCancelLine() {
  const externalOrderId = await scenarioBasicOrder();
  await post(
    envelope({
      eventType: 'ORDER_LINE_CANCELLED',
      lineCancellation: { externalOrderId, externalLineId: 'line-2', reason: 'Guest changed their mind.' },
    }),
  );
}

async function scenarioCancelOrder() {
  const externalOrderId = await scenarioBasicOrder();
  await post(
    envelope({
      eventType: 'ORDER_CANCELLED',
      orderCancellation: { externalOrderId, reason: 'Guest left.' },
    }),
  );
}

const SCENARIOS = {
  'basic-order': scenarioBasicOrder,
  duplicate: scenarioDuplicate,
  'out-of-order': scenarioOutOfOrder,
  'cancel-line': scenarioCancelLine,
  'cancel-order': scenarioCancelOrder,
};

async function main() {
  const [scenario] = process.argv.slice(2);
  if (!scenario || !SCENARIOS[scenario]) {
    console.error(`Usage: node src/simulator/posSimulator.js <${Object.keys(SCENARIOS).join('|')}>`);
    process.exit(1);
  }
  if (!ADMIN_TOKEN) {
    console.error('Set ADMIN_TOKEN to an administrator access token.');
    process.exit(1);
  }
  await SCENARIOS[scenario]();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});