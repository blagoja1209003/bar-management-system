# Management Live View — Backend Handoff

The minimal management frontend never sends `establishmentId`. The backend derives establishment scope from the authenticated management session and returns data only for that establishment.

## Frontend boundary

The management UI imports only these functions from `src/api/managementLive.js`:

- `loadManagementLiveView()`
- `subscribeToManagementLiveEvents(callbacks)`
- `loadCompletedTicketHistory(filters)`

Production integration should replace the simulated implementations in that API file while keeping their returned object shapes stable. No management page, hook, or visual component should need backend-specific code.

## Suggested routes

### `GET /api/management/live-view`

Returns one authoritative snapshot containing:

- current business-day metadata;
- all registered stations, including unassigned stations;
- designated worker per station;
- completed item units per station for the business day;
- unaccepted station-ticket count and current active ticket;
- every open WorkSession and its session statistics.

### `GET /api/management/live-view/events`

Authenticated SSE stream. Events only invalidate the current snapshot:

```json
{
  "eventId": "event-uuid",
  "type": "operations-changed",
  "reason": "TICKET_FINISHED",
  "stationId": "station-coffee",
  "occurredAt": "2026-08-20T18:30:00.000Z"
}
```

After receiving an event, the frontend calls `loadManagementLiveView()` again. The SSE event is a notification, not the source of truth.

### `GET /api/management/ticket-history`

Suggested query parameters:

- `datePreset=current-business-day|last-7-days|last-30-days`
- `stationId=all|<uuid>`
- `employeeId=all|<uuid>`
- `page=<positive integer>`
- `pageSize=<5-25>`

Version 1 history is read-only and returns completed station tickets only.

## Metric definitions

- **Completed items:** sum of order-line quantity on completed station tickets. A line with quantity 3 counts as three item units.
- **Tickets waiting:** count of unaccepted station tickets. The accepted ticket is shown separately as in progress.
- **Employee credit:** belongs to the responsible employee recorded when the station ticket was accepted, including quick-switch acceptance.
- **Employee session statistics:** include work completed at or after the employee's current open WorkSession start.
- **Current business day:** follows the establishment's configured IANA time zone and business-day cutoff.
- **Reopened ticket:** when reopening is added, count a station ticket only once in completed throughput; retain every workflow event in the audit history.

## Security

All three routes require an authenticated management session. The backend must verify the secure session cookie and management permission. Frontend route guards are navigation behavior, not the security boundary.

## Simulation note

The current simulation uses `BroadcastChannel` plus a same-tab `CustomEvent`. This allows a worker action in one browser tab to refresh an open manager view in another tab. Production replaces that mechanism with authenticated SSE inside `managementLive.js`.
