# Work Queue Simulation API Contract

This contract is intentionally limited to the current Work Queue vertical slice. The server keeps its state in memory and does not implement authentication, Prisma, PostgreSQL, or a real POS provider.

Base URL while running locally: `http://localhost:4170`

## Load current Work Queue

`GET /api/establishments/bar-1/stations/station-coffee/tickets`

Returns the station, tablet, FIFO ticket queue, current active work, and quick-switch candidates.

## Accept next ticket

`POST /api/establishments/bar-1/stations/station-coffee/tickets/next/accept`

```json
{
  "expectedTicketId": "1042",
  "expectedVersion": 1,
  "actingEmployeeId": "employee-peter"
}
```

Normal acceptance and quick-switch use this same route. Only `actingEmployeeId` changes. The server verifies that the submitted ticket is still first in the queue.

Important conflicts return HTTP `409`, with codes including `QUEUE_CHANGED` and `STATION_BUSY`.

## Complete active ticket

`PATCH /api/establishments/bar-1/station-tickets/1042/complete`

```json
{
  "expectedVersion": 2,
  "expectedResponsibleEmployeeId": "employee-peter"
}
```

The server verifies ticket identity, version, and responsible employee before completing it.

## Station event stream

`GET /api/establishments/bar-1/stations/station-coffee/events`

This is an SSE connection. It sends `queue-changed` events after a ticket is received, accepted, completed, or after the simulation is reset.

Example event data:

```json
{
  "eventId": 4,
  "type": "QUEUE_CHANGED",
  "reason": "TICKET_RECEIVED",
  "stationId": "station-coffee",
  "occurredAt": "2026-08-06T12:00:00.000Z"
}
```

The event is a notification, not the new source of truth. After receiving it, the client calls the Work Queue GET route again.

## Development-only POS intake

`POST /api/dev/simulated-pos/orders`

```json
{
  "externalOrderId": "SIM-2001",
  "tableRef": "Table 9",
  "items": [
    {
      "name": "Cappuccino",
      "qty": 2,
      "modifiers": "Oat milk"
    }
  ]
}
```

This route must not exist in production. It temporarily represents the future POS integration.

## Development state

`GET /api/dev/state`

Returns queue count, active work, and completed tickets for the simulator dashboard.

## Reset simulation

`POST /api/dev/reset`

Restores the original three-ticket queue and broadcasts an SSE event.

