const BASE_URL = process.env.SIMULATION_URL ?? 'http://localhost:4170';

async function request(path, options) {
  const response = await fetch(`${BASE_URL}${path}`, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      `${options?.method ?? 'GET'} ${path} failed: ${response.status} ${JSON.stringify(data)}`,
    );
  }

  return data;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function waitForSseText(reader, expectedText, timeoutMs = 4_000) {
  const decoder = new TextDecoder();
  let receivedText = '';

  const timeout = new Promise((_, reject) => {
    setTimeout(
      () => reject(new Error(`Timed out waiting for SSE text: ${expectedText}`)),
      timeoutMs,
    );
  });

  const reading = (async () => {
    while (true) {
      const { value, done } = await reader.read();

      if (done) {
        throw new Error('SSE connection closed before the expected event arrived.');
      }

      receivedText += decoder.decode(value, { stream: true });

      if (receivedText.includes(expectedText)) {
        return receivedText;
      }
    }
  })();

  return Promise.race([reading, timeout]);
}

const abortController = new AbortController();

try {
  console.log('1. Resetting simulation...');
  await request('/api/dev/reset', { method: 'POST' });

  console.log('2. Opening SSE stream...');
  const sseResponse = await fetch(
    `${BASE_URL}/api/establishments/bar-1/stations/station-coffee/events`,
    { signal: abortController.signal },
  );
  assert(sseResponse.ok, 'SSE endpoint should return HTTP 200.');
  const sseReader = sseResponse.body.getReader();

  console.log('3. Creating an order through the simulated POS API...');
  const created = await request('/api/dev/simulated-pos/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      externalOrderId: 'SMOKE-TEST-ORDER',
      tableRef: 'Table Test',
      items: [
        {
          name: 'Test Cappuccino',
          qty: 1,
          modifiers: 'Automated smoke test',
        },
      ],
    }),
  });
  assert(created.ticket.state === 'NEW', 'Created ticket should be NEW.');

  console.log('4. Confirming that SSE announced the new ticket...');
  const sseText = await waitForSseText(sseReader, 'TICKET_RECEIVED');
  assert(sseText.includes('queue-changed'), 'SSE event should be queue-changed.');

  console.log('5. Loading the Work Queue through REST...');
  const snapshot = await request(
    '/api/establishments/bar-1/stations/station-coffee/tickets',
  );
  assert(snapshot.ticketQueue.length === 4, 'Queue should contain four tickets.');

  const nextTicket = snapshot.ticketQueue[0];

  console.log('6. Accepting the actual first ticket as Marc...');
  const accepted = await request(
    '/api/establishments/bar-1/stations/station-coffee/tickets/next/accept',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': crypto.randomUUID(),
      },
      body: JSON.stringify({
        expectedTicketId: nextTicket.id,
        expectedVersion: nextTicket.version,
        actingEmployeeId: 'employee-marc',
      }),
    },
  );
  assert(
    accepted.responsibleEmployee.name === 'Marc',
    'Marc should be the responsible employee.',
  );

  console.log('7. Completing the accepted ticket...');
  const completed = await request(
    `/api/establishments/bar-1/station-tickets/${accepted.ticket.id}/complete`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': crypto.randomUUID(),
      },
      body: JSON.stringify({
        expectedVersion: accepted.ticket.version,
        expectedResponsibleEmployeeId: accepted.responsibleEmployee.id,
      }),
    },
  );
  assert(
    completed.finishedWork.ticket.state === 'COMPLETED',
    'Finished ticket should be COMPLETED.',
  );

  console.log('8. Confirming that active work is now empty...');
  const finalSnapshot = await request(
    '/api/establishments/bar-1/stations/station-coffee/tickets',
  );
  assert(finalSnapshot.activeWork === null, 'Active work should be empty.');

  console.log('9. Restoring the initial state...');
  await request('/api/dev/reset', { method: 'POST' });

  console.log('PASS: REST, SSE, POS intake, Accept, Finish, and Reset all work.');
} catch (error) {
  console.error(`FAIL: ${error.message}`);
  process.exitCode = 1;
} finally {
  abortController.abort();
}

