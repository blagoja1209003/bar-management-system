# Bar System Work Queue Simulation

This isolated project demonstrates the current Work Queue vertical slice with:

- Real REST requests using `fetch()`.
- A real SSE connection using `EventSource`.
- A mock Node backend with server-side memory.
- FIFO acceptance: workers can accept only the first waiting ticket.
- Default-worker and no-PIN quick-switch acceptance through the same route.
- Responsible-employee confirmation on Finish.
- Ticket ID and version conflict checks.
- A development-only POS simulator that creates new orders.
- Automatic updates across multiple browser tabs.

Nothing in the existing Bar System frontend is changed. This folder is a separate learning and integration sandbox.

## What is real and what is simulated?

Real in this project:

- Browser-to-server HTTP requests.
- JSON request and response bodies.
- HTTP methods and status codes.
- Server-side validation.
- A long-lived SSE connection.
- Live updates between browser tabs.

Still simulated:

- The backend stores information in memory instead of PostgreSQL.
- The employee, tablet, station, and initial tickets are hardcoded.
- There is no authentication or WorkSession validation.
- The POS intake route is a development tool, not a provider integration.
- Idempotency keys are sent but are not persisted or enforced yet.
- Restarting the Node server resets all progress.

## Requirements

- Node.js 20 or newer.
- npm.

The computer used to create this simulation already has a compatible Node version.

## First-time setup

Open PowerShell and run:

```powershell
cd "current_location"
npm install
```

You only need `npm install` the first time, or after dependencies change.

## Start the simulation

```powershell
cd "current_location"
npm run dev
```

The terminal prints two addresses:

- Worker tablet: <http://localhost:4170/?view=worker>
- POS simulator: <http://localhost:4170/?view=pos>

Keep the terminal open. Press `Ctrl+C` when you want to stop the server.

If the terminal says `Port 4170 is already in use`, another copy of the simulation is already running. Use the existing browser addresses, or return to the terminal running that copy, press `Ctrl+C`, and then run `npm run dev` again. Do not start the simulation twice.

## Recommended demonstration

1. Start the simulation with `npm run dev`.
2. Open the Worker tablet address in one browser tab.
3. Open the POS simulator address in a second tab.
4. On the POS page, click **Add sample coffee order**.
5. Watch the waiting count change on the POS page.
6. Switch to the worker tab. The new ticket appears automatically through SSE.
7. Accept the first ticket as Peter.
8. Finish it using **Finish as Peter**.
9. Accept another ticket through **Not Peter? Accept as...** and select Marc.
10. Confirm that the Finish button now says **Finish as Marc**.

You may also press `N` on the POS page to create a sample order, provided you are not currently typing in an input field.

## Test multiple worker screens

1. Open the Worker tablet address in two tabs.
2. Accept the next ticket in the first tab.
3. The backend broadcasts `TICKET_ACCEPTED` through SSE.
4. The second tab receives the event and reloads the current state through REST.
5. Both screens display the same active ticket and responsible employee.

This is the main behavior that browser `localStorage` could not simulate reliably.

## Create a custom order

On the POS simulator page, enter:

- Table reference.
- Drink name.
- Quantity.
- Optional modifiers.

Then click **Send order**. The backend adds the new ticket at the end of the Coffee queue and broadcasts `TICKET_RECEIVED`.

## Reset the data

Click **Reset simulation** on the POS page. This restores tickets `1042`, `1043`, and `1044`.

Restarting the server also restores the original state because this version deliberately uses server memory instead of a database.

## How the communication works

### Page opening

1. React calls the Work Queue GET route.
2. The server returns the complete current snapshot.
3. React displays the station, queue, active work, and employees.
4. React opens the SSE connection.

### New POS order

1. The POS simulator sends a POST request.
2. The server validates and creates the ticket.
3. The server appends it to the queue.
4. The server broadcasts a `queue-changed` SSE event.
5. Worker screens receive the notification.
6. Each worker screen calls GET to load the latest truth.

### Accept

1. React submits the expected first ticket ID, version, and acting employee ID.
2. The server independently reads its actual first ticket.
3. The server rejects stale or invalid requests.
4. On success, the server moves the ticket into active work.
5. It broadcasts an SSE event.

### Finish

1. React submits the active ticket version and responsible employee ID.
2. The server checks them against its state.
3. The server completes and retains the ticket in its development history.
4. It clears active work and broadcasts an SSE event.

## Important files

- `server/server.js`: HTTP routes and SSE connections.
- `server/state.js`: temporary backend state and business rules.
- `src/api/ticketsApi.js`: frontend API calls and SSE subscription.
- `src/pages/WorkQueue.jsx`: isolated React copy of the worker workflow.
- `src/pages/PosSimulator.jsx`: development-only order creator.
- `API_CONTRACT.md`: concise routes, bodies, and expected behavior for backend discussion.

## API reference

See [API_CONTRACT.md](./API_CONTRACT.md) for the exact endpoints and request bodies.

## Production replacement path

The frontend API contract can remain mostly unchanged while the backend evolves:

1. Replace server memory with PostgreSQL and Prisma transactions.
2. Read tablet and employee identity from authenticated sessions.
3. Validate open WorkSessions and responsibility in the backend.
4. Persist workflow events and idempotency records.
5. Add SSE event-cursor recovery.
6. Remove or disable every `/api/dev/*` route in production.
7. Replace the simulated POS route with a provider-specific adapter once its contract is known.

The worker page should never need to know how PostgreSQL or the POS provider works. It only communicates through the API contract.

## Build check

To verify that the React frontend can create a production bundle:

```powershell
npm run build
```

The generated `dist` folder is ignored by Git and is not needed for development.

## Automated full-flow check

Leave `npm run dev` running in the first PowerShell window. Open a second PowerShell window and run:

```powershell
cd "current_location"
npm run test:simulation
```

The test creates a simulated order, confirms that SSE announces it, loads the queue, accepts the real first ticket as Marc, completes it, and resets the simulation. A successful run ends with:

```text
PASS: REST, SSE, POS intake, Accept, Finish, and Reset all work.
```
