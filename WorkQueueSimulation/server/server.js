import http from 'node:http';
import process from 'node:process';
import { createServer as createViteServer } from 'vite';
import {
  SimulationError,
  acceptNextTicket,
  createSimulatedOrder,
  finishActiveTicket,
  getDevelopmentState,
  getWorkQueueSnapshot,
  resetSimulation,
} from './state.js';

const PORT = Number(process.env.PORT ?? 4170);
const ESTABLISHMENT_ID = 'bar-1';
const STATION_ID = 'station-coffee';

const sseClients = new Set();
let eventCursor = 0;

function applyCommonHeaders(response) {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Idempotency-Key',
  );
  response.setHeader(
    'Access-Control-Allow-Methods',
    'GET, POST, PATCH, OPTIONS',
  );
}

function sendJson(response, status, body) {
  applyCommonHeaders(response);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
  });
  response.end(JSON.stringify(body));
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';

    request.on('data', (chunk) => {
      body += chunk;

      if (body.length > 1_000_000) {
        reject(
          new SimulationError(
            413,
            'BODY_TOO_LARGE',
            'The request body is too large.',
          ),
        );
        request.destroy();
      }
    });

    request.on('end', () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(
          new SimulationError(
            400,
            'INVALID_JSON',
            'The request body must contain valid JSON.',
          ),
        );
      }
    });

    request.on('error', reject);
  });
}

function validateLocation(establishmentId, stationId) {
  if (
    establishmentId !== ESTABLISHMENT_ID ||
    stationId !== STATION_ID
  ) {
    throw new SimulationError(
      404,
      'STATION_NOT_FOUND',
      'The requested simulated station does not exist.',
    );
  }
}

function writeSseEvent(response, { id, event, data }) {
  response.write(`id: ${id}\n`);
  response.write(`event: ${event}\n`);
  response.write(`data: ${JSON.stringify(data)}\n\n`);
}

function broadcastQueueChanged(reason) {
  eventCursor += 1;

  const payload = {
    eventId: eventCursor,
    type: 'QUEUE_CHANGED',
    reason,
    stationId: STATION_ID,
    occurredAt: new Date().toISOString(),
  };

  for (const response of sseClients) {
    writeSseEvent(response, {
      id: eventCursor,
      event: 'queue-changed',
      data: payload,
    });
  }
}

function openSseConnection(request, response) {
  applyCommonHeaders(response);
  response.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  response.write(': SSE connection established\n\n');
  sseClients.add(response);

  writeSseEvent(response, {
    id: eventCursor,
    event: 'connected',
    data: {
      type: 'CONNECTED',
      stationId: STATION_ID,
      currentEventId: eventCursor,
    },
  });

  request.on('close', () => {
    sseClients.delete(response);
  });
}

async function handleApiRequest(request, response, url) {
  const { method } = request;
  const { pathname } = url;

  if (method === 'OPTIONS') {
    applyCommonHeaders(response);
    response.writeHead(204);
    response.end();
    return true;
  }

  if (method === 'GET' && pathname === '/api/health') {
    sendJson(response, 200, {
      status: 'ok',
      service: 'work-queue-simulation',
    });
    return true;
  }

  const workQueueMatch = pathname.match(
    /^\/api\/establishments\/([^/]+)\/stations\/([^/]+)\/tickets$/,
  );

  if (method === 'GET' && workQueueMatch) {
    validateLocation(workQueueMatch[1], workQueueMatch[2]);
    sendJson(response, 200, getWorkQueueSnapshot());
    return true;
  }

  const acceptMatch = pathname.match(
    /^\/api\/establishments\/([^/]+)\/stations\/([^/]+)\/tickets\/next\/accept$/,
  );

  if (method === 'POST' && acceptMatch) {
    validateLocation(acceptMatch[1], acceptMatch[2]);
    const body = await readJsonBody(request);
    const acceptedWork = acceptNextTicket(body);
    broadcastQueueChanged('TICKET_ACCEPTED');
    sendJson(response, 200, acceptedWork);
    return true;
  }

  const finishMatch = pathname.match(
    /^\/api\/establishments\/([^/]+)\/station-tickets\/([^/]+)\/complete$/,
  );

  if (method === 'PATCH' && finishMatch) {
    if (finishMatch[1] !== ESTABLISHMENT_ID) {
      throw new SimulationError(
        404,
        'ESTABLISHMENT_NOT_FOUND',
        'The simulated establishment does not exist.',
      );
    }

    const body = await readJsonBody(request);
    const result = finishActiveTicket(finishMatch[2], body);
    broadcastQueueChanged('TICKET_COMPLETED');
    sendJson(response, 200, result);
    return true;
  }

  const eventsMatch = pathname.match(
    /^\/api\/establishments\/([^/]+)\/stations\/([^/]+)\/events$/,
  );

  if (method === 'GET' && eventsMatch) {
    validateLocation(eventsMatch[1], eventsMatch[2]);
    openSseConnection(request, response);
    return true;
  }

  if (method === 'POST' && pathname === '/api/dev/simulated-pos/orders') {
    const body = await readJsonBody(request);
    const ticket = createSimulatedOrder(body);
    broadcastQueueChanged('TICKET_RECEIVED');
    sendJson(response, 201, { ticket });
    return true;
  }

  if (method === 'GET' && pathname === '/api/dev/state') {
    sendJson(response, 200, getDevelopmentState());
    return true;
  }

  if (method === 'POST' && pathname === '/api/dev/reset') {
    const developmentState = resetSimulation();
    broadcastQueueChanged('SIMULATION_RESET');
    sendJson(response, 200, developmentState);
    return true;
  }

  if (pathname.startsWith('/api/')) {
    sendJson(response, 404, {
      code: 'ROUTE_NOT_FOUND',
      message: 'The requested simulation API route does not exist.',
    });
    return true;
  }

  return false;
}

let vite;

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);

  handleApiRequest(request, response, url)
    .then((handled) => {
      if (handled) {
        return;
      }

      vite.middlewares(request, response, (error) => {
        if (error) {
          console.error(error);
          response.statusCode = 500;
          response.end('Frontend development server error.');
        }
      });
    })
    .catch((error) => {
      if (response.headersSent) {
        response.end();
        return;
      }

      if (error instanceof SimulationError) {
        sendJson(response, error.status, {
          code: error.code,
          message: error.message,
        });
        return;
      }

      console.error(error);
      sendJson(response, 500, {
        code: 'INTERNAL_SIMULATION_ERROR',
        message: 'The mock backend encountered an unexpected error.',
      });
    });
});

vite = await createViteServer({
  server: {
    middlewareMode: true,
    hmr: { server },
  },
  appType: 'spa',
});

const keepAliveTimer = setInterval(() => {
  for (const response of sseClients) {
    response.write(': keep-alive\n\n');
  }
}, 20_000);

server.on('error', async (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error('');
    console.error(`Port ${PORT} is already in use.`);
    console.error('Another simulation may already be running.');
    console.error('Stop it with Ctrl+C, or open the existing simulation.');
    console.error('');
    await vite.close();
    process.exit(1);
  }

  console.error(error);
  await vite.close();
  process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('');
  console.log('Bar System Work Queue Simulation');
  console.log(`Worker tablet: http://localhost:${PORT}/?view=worker`);
  console.log(`POS simulator: http://localhost:${PORT}/?view=pos`);
  console.log('Press Ctrl+C to stop.');
  console.log('');
});

async function shutdown() {
  clearInterval(keepAliveTimer);

  for (const response of sseClients) {
    response.end();
  }

  await vite.close();
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
