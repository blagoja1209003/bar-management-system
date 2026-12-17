export const ESTABLISHMENT_ID = 'bar-1';
export const STATION_ID = 'station-coffee';

async function readJsonResponse(response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || 'The request failed.');
    error.status = response.status;
    error.code = data.code || 'UNKNOWN_ERROR';
    throw error;
  }

  return data;
}

export async function loadWorkQueue() {
  const response = await fetch(
    `/api/establishments/${ESTABLISHMENT_ID}/stations/${STATION_ID}/tickets`,
  );

  return readJsonResponse(response);
}

export async function acceptNextTicket(ticket, employee) {
  const response = await fetch(
    `/api/establishments/${ESTABLISHMENT_ID}/stations/${STATION_ID}/tickets/next/accept`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': crypto.randomUUID(),
      },
      body: JSON.stringify({
        expectedTicketId: ticket.id,
        expectedVersion: ticket.version,
        actingEmployeeId: employee.id,
      }),
    },
  );

  return readJsonResponse(response);
}

export async function finishTicket(activeWork) {
  const response = await fetch(
    `/api/establishments/${ESTABLISHMENT_ID}/station-tickets/${activeWork.ticket.id}/complete`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': crypto.randomUUID(),
      },
      body: JSON.stringify({
        expectedVersion: activeWork.ticket.version,
        expectedResponsibleEmployeeId: activeWork.responsibleEmployee.id,
      }),
    },
  );

  return readJsonResponse(response);
}

export function subscribeToStationEvents({
  onQueueChanged,
  onConnectionChange,
  onError,
}) {
  const eventSource = new EventSource(
    `/api/establishments/${ESTABLISHMENT_ID}/stations/${STATION_ID}/events`,
  );

  eventSource.addEventListener('open', () => {
    onConnectionChange?.(true);
  });

  eventSource.addEventListener('queue-changed', (event) => {
    try {
      onQueueChanged?.(JSON.parse(event.data));
    } catch (error) {
      onError?.(error);
    }
  });

  eventSource.addEventListener('error', () => {
    onConnectionChange?.(false);
    onError?.(
      new Error('Live updates disconnected. The browser will retry automatically.'),
    );
  });

  return () => eventSource.close();
}

/*Simulaciski od tuka pa natamu za POSot*/

export async function createSimulatedOrder(order) {
  const response = await fetch('/api/dev/simulated-pos/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  });

  return readJsonResponse(response);
}

export async function loadDevelopmentState() {
  const response = await fetch('/api/dev/state');
  return readJsonResponse(response);
}

export async function resetDevelopmentSimulation() {
  const response = await fetch('/api/dev/reset', {
    method: 'POST',
  });

  return readJsonResponse(response);
}

