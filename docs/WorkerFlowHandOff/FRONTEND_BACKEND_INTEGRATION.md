# Frontend and Backend Integration Guide

## Purpose

This document explains how the current Bar System frontend is prepared for a real backend.

The main idea is simple:

```text
React page -> API adapter file -> backend -> database
```

The React pages should not know whether data comes from browser simulation storage or a real backend. They only call named functions. Today, those functions simulate the backend awaiting real implementatixn.

This keeps the page design and page logic stable while backend work progresses.

## The important rule

The backend integration work belongs mainly in these files:

- `RealFrontend/src/api/auth.js`
- `RealFrontend/src/api/stations.js`
- `RealFrontend/src/api/tickets.js`

The backend developer should not need to change these frontend pages:

- `RealFrontend/src/pages/access/SignIn.jsx`
- `RealFrontend/src/pages/worker/StationConfig.jsx`
- `RealFrontend/src/pages/worker/WorkQueue.jsx`
- `RealFrontend/src/routes/RequireAccess.jsx`

The adapter function names and the shapes of the data they return are the agreement between frontend and backend. The implementation behind those functions may change; the page-facing contract should not.

## Important terms

### Page

A page is what a user sees and interacts with. For example, `WorkQueue.jsx` shows tickets and buttons.

### API adapter

An adapter is a small JavaScript file between the page and the backend. It translates a page request into a backend request and translates the backend response into data the page understands.

### Session

A session proves that a user has successfully signed in. Workers have a `WORK` session. Managers and admins have a `MANAGEMENT` session.

### Station

A station is a type of work area, currently `COFFEE` or `DRINKS`.

### Tablet

A tablet is a registered device. It is assigned to one station type and displays that station's queue.

### Station ticket

A station ticket is the part of an order that belongs to one station. The Coffee tablet sees coffee work; the Drinks tablet sees drinks work.

### SSE

Server-Sent Events are a live connection from backend to frontend. The backend uses SSE to say, "this station queue changed." The frontend then requests the latest full queue using REST.

### Establishment scope in the minimal contract

The frontend does not send `establishmentId` in a path, query parameter, or request body. The backend derives the establishment from the authenticated session and verifies that the current employee, tablet, station, and requested data belong to it. The broader resource API may still use establishment-scoped administrative routes, but those routes are not part of this minimal frontend integration contract.

## High-level flow

```text
Worker signs in
    -> frontend receives worker session
    -> worker opens Station Configuration
    -> worker selects Coffee or Drinks for this tablet
    -> worker opens Work Queue
    -> worker accepts the first waiting ticket
    -> worker finishes the accepted ticket

Backend sends queue-changed event
    -> frontend receives the event
    -> frontend reloads the current queue
```

## Authentication

### Sign-in page

The same sign-in page supports both workers and management users.

- A worker leaves username empty and enters a four-digit PIN.
- A manager or admin enters a username and password.

The page calls:

```js
signIn({ username, credential })
```

Worker example:

```js
{
  username: null,
  credential: '1234',
}
```

Management example:

```js
{
  username: 'manager',
  credential: 'password',
}
```

The backend response must have this shape:

```js
{
  accessMode: 'worker' | 'management',
  employee: {
    id: 'employee-id',
    name: 'Peter',
  },
  session: {
    id: 'session-id',
    type: 'WORK' | 'MANAGEMENT',
    startedAt: '2026-08-11T10:00:00.000Z',
  },
}
```

The frontend uses `accessMode` to choose the correct starting page:

- `worker` goes to `/station-config`.
- `management` goes to `/management`.

### Route protection

Protected routes use `RequireAccess.jsx`. It calls:

```js
loadAuthSession()
```

The function has three possible outcomes:

| Situation | Result |
| --- | --- |
| Valid session | Return the session object. |
| No session or expired session | Return `null`; frontend redirects to `/sign-in`. |
| Network or server problem | Throw an error; frontend shows an access-check error. |

In production, `loadAuthSession()` should call a session endpoint, such as `GET /api/auth/session`. A missing or expired session should become `null`, not a general application error.

### Security requirement

The frontend guard improves navigation, but it is not security by itself. Every protected backend endpoint must check the session and authorization itself.

Production authentication should use a secure `HttpOnly` cookie. PINs and passwords must never be stored in browser storage.

## Station Configuration

Station Configuration tells the frontend which worker is using which tablet and which station the tablet should display.

The page calls:

```js
loadStationSetup()
```

The response must contain everything the page needs:

```js
{
  employee: {
    id: 'employee-peter',
    name: 'Peter',
  },
  tablet: {
    id: 'tablet-1',
    name: 'Tablet 1',
  },
  availableStations: [
    {
      id: 'station-coffee',
      type: 'COFFEE',
      name: 'Coffee',
    },
    {
      id: 'station-drinks',
      type: 'DRINKS',
      name: 'Drinks',
    },
  ],
  selectedStationId: 'station-coffee' | null,
}
```

The page shows names and station icons. It does not decide which employee, tablet, or stations exist; that information comes from the adapter/backend.

When the worker continues, the page calls:

```js
assignTabletStation({ stationId })
```

The production adapter identifies the tablet with its token header:

```http
POST /api/tablet-station-assignments
X-Tablet-Token: <tabletToken>
Content-Type: application/json
```

Request body:

```js
{
  stationId: 'station-drinks',
}
```

Successful assignment returns `204 No Content`. The next station-setup or
work-queue read returns the authoritative saved assignment.

The backend derives the tablet from `X-Tablet-Token` and must validate that
the tablet is active, the station exists, and the current worker/session is
allowed to perform the action.

## Work Queue

### Loading the queue

The page calls:

```js
loadWorkQueue()
```

It receives the complete current state needed by the queue page:

```js
{
  station: {
    id: 'station-coffee',
    type: 'COFFEE',
    name: 'Coffee',
  },
  tablet: {
    id: 'tablet-1',
    name: 'Tablet 1',
    connectivity: 'Live',
    defaultWorker: {
      id: 'employee-peter',
      name: 'Peter',
    },
  },
  ticketQueue: [/* waiting station tickets */],
  activeWork: null, // or an ActiveWork object
  quickSwitchCandidates: [
    { id: 'employee-marc', name: 'Marc' },
  ],
}
```

A waiting station ticket contains:

```js
{
  id: 'station-ticket-id',
  version: 1,
  state: 'NEW',
  tableRef: 'Table 7',
  stationAvailableAt: 'ISO UTC timestamp',
  items: [
    {
      id: 'line-id',
      qty: 2,
      name: 'Cappuccino',
      modifiers: 'oat milk',
    },
  ],
}
```

### Accepting the next ticket

The worker does not choose a ticket manually. The frontend sends the first ticket in the current queue to:

```js
acceptNextTicket(ticket, employee)
```

The frontend passes the complete employee object so the adapter can send the employee ID to the backend. Names are for display; IDs are for reliable system identity.

The important backend request fields are:

```js
{
  expectedTicketId: ticket.id,
  expectedVersion: ticket.version,
  actingEmployeeId: employee.id,
}
```

The `expectedTicketId` and `expectedVersion` protect the "accept next ticket" rule. If another action changed the queue first, the backend can reject the request instead of accidentally accepting the wrong ticket.

The response is active work:

```js
{
  ticket: {
    id: 'station-ticket-id',
    version: 2,
    state: 'ACCEPTED',
  },
  responsibleEmployee: {
    id: 'employee-marc',
    name: 'Marc',
  },
  acceptedAt: 'ISO UTC timestamp',
}
```

Quick switch chooses another on-shift employee for this one acceptance. It does not change the tablet's default worker or station assignment.

### Finishing the active ticket

The page calls:

```js
finishTicket(activeWork)
```

The adapter can build a backend request from:

```js
{
  ticketId: activeWork.ticket.id,
  expectedVersion: activeWork.ticket.version,
  responsibleEmployeeId:
    activeWork.responsibleEmployee.id,
}
```

The backend must verify all of the following:

- The ticket is still active.
- The ticket version has not changed unexpectedly.
- The responsible employee has an open `WORK` session.
- The responsible employee is still allowed to complete that station ticket.

The response is:

```js
{
  finishedWork: {
    // completed ticket and responsibility information
  },
  finishedAt: 'ISO UTC timestamp',
}
```

### Why `acceptedAt` matters

`acceptedAt` is the time the ticket was first accepted. It drives the preparation timer.

It must not be replaced by a later manager reassignment time. Otherwise a manager reassignment would falsely make a long-running ticket look new in reports.

## Live queue updates with SSE

The queue page calls:

```js
subscribeToStationEvents({
  stationId,
  onQueueChanged,
  onConnectionChange,
  onError,
})
```

The current frontend simulation uses a browser event. The real backend version should open an SSE connection for the selected station.

An event should have this shape:

```js
{
  type: 'queue-changed',
  reason: 'TICKET_CREATED' | 'TICKET_ACCEPTED' | 'TICKET_FINISHED',
  stationId: 'station-coffee',
  occurredAt: 'ISO UTC timestamp',
}
```

When an event arrives for the current station, the frontend calls `loadWorkQueue()` again.

The event is only a notification that something changed. It is not the full source of truth. The REST queue request always returns the authoritative current state.

## Simulation versus production

| Current simulation | Production replacement |
| --- | --- |
| `sessionStorage` in `auth.js` | Secure `HttpOnly` session cookie and auth API routes. |
| `localStorage` station assignment in `stations.js` | Database-backed tablet-station assignment API. |
| `localStorage` ticket queue in `tickets.js` | Database-backed ticket/workflow API. |
| Browser `CustomEvent` queue event | Backend SSE stream using `EventSource`. |

The adapter function names and page-facing data shapes should remain unchanged during this replacement.

## Current frontend behavior verified

- Worker PIN sign-in works.
- Management username/password sign-in works.
- Protected worker and management routes redirect correctly.
- Station setup loads worker, tablet, station options, and saved station selection.
- Coffee and Drinks station selection persists in the simulation.
- Default-worker ticket acceptance works.
- Quick-switch ticket acceptance works.
- Accepted ticket state persists across page refresh in the simulation.
- Ticket finishing works.
- Ticket timers use `stationAvailableAt` while waiting and `acceptedAt` while active.
- Simulated queue-changed events trigger a queue refresh.
- Frontend lint and production build pass.

### ZA PODOBRA VIZUELIZACIJA VIDI JA SLIKATA VO ISTIOV FOLDER ###
