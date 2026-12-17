# System Architecture

## 1. System purpose

Bar-System receives order events from a simulator and later the bar's POS, routes each drink line to the correct preparation station, lets identified bartenders accept and complete tickets on shared tablets, and gives authorized management users a trustworthy operational history and analytics. Guest reviews and scheduled reports extend the system after the core bartender workflow is stable.

## 2. Users and clients

- **Workers:** Bartenders and baristas enter a unique username and PIN or password on registered tablets, select any active station type, and use the worker layout for that tablet's active station assignment. Every active worker may work at every active station in Version 1.
- **Administrators:** Owners and authorized managers use the shared management analytics layout in a desktop browser, including permitted timeline recovery. The broad administrator configuration panel is later frontend work.
- **Analysts:** Analysts use permission-limited management and analytics views in a desktop browser.
- **Guests:** Customers open the public review layout on a mobile browser by scanning a table QR code.
- **Future support users:** Integration, device, audit, and broad configuration views belong to the later administrator panel. Their permissions remain separable so a restricted support role can later reuse them without new core pages. Manager reassignment and reopen are current protected timeline actions, not deferred support views.
- **Servers:** Servers continue using the existing POS and do not use Bar-System to start, accept, or finish orders.

## 3. Major parts

**Frontend:** One React single-page application with a registered-tablet worker layout and a protected management/analyst analytics layout. The Should Have review module adds a public guest-review layout to the same SPA. W02 is the complete worker workspace for the next preview, Accept, accepted-work cards, changes, and Finish; W03 and `/work/tickets/:ticketId` are removed. M01 provides read-only live monitoring. M03 provides permission-controlled manager reassignment and reopen dialogs. The broad administrator configuration panel is later frontend work.

**Backend:** One modular Node.js application exposing versioned REST endpoints and a Server-Sent Events (SSE) channel. Its modules cover employee authentication and roles, worker sessions, tablet/station assignments, bar configuration, source adapters, orders, routing, sub-ticket workflow, reviews, analytics, reports, audit history, and administrator recovery operations. Background workers handle retryable or scheduled work.

**Database:** Each bar uses its own PostgreSQL database accessed through Prisma. Version 1 stores login and management activation/recovery fields directly on `EMPLOYEE`, roles in `EMPLOYEE_ROLE`, active worker identity in `WORK_SESSION`, tablet/station assignments, orders, current logical order lines, append-only source input and workflow events, reviews, and audit records. Signed short-lived client tokens are not stored as separate database rows. Provider-specific POS connections and external mappings are added after provider information arrives. Reviews and scheduled-report persistence are separate Should Have modules and may be introduced through later migrations.

**External services:** A simulator is the initial order source. A POS adapter later receives webhooks or polls the real POS. An email provider delivers management invitations, account-recovery messages, and later scheduled reports. Production monitoring receives health, metric, trace, and error information. A durable job queue supports background processing.

## 4. Responsibilities

| Part | Expected and allowed responsibilities | Must not be trusted to do |
|---|---|---|
| React SPA | Present permitted views, collect username and PIN/password login plus station selection, show the tablet default and one-action actor, show live state, preserve safe unsaved input, and request backend actions | Enforce security by hiding controls, create authoritative timestamps, or decide workflow validity |
| Node.js backend | Authenticate, authorize, validate the deployment's bar boundary, maintain work sessions and tablet assignments, route, enforce exclusive sub-ticket transitions, calculate authoritative metrics, coordinate transactions, and expose data | Trust client-provided roles, actor identity, timestamps, station scope, database selection, establishment scope, or calculated results |
| Source adapter | Verify and translate simulator/POS events into the canonical order contract | Write directly to worker or analytics data models |
| Background worker | Reconcile imports, build aggregates, generate reports, retry delivery, and record outcomes | Change workflow history without using approved domain rules |
| PostgreSQL | Enforce relationships and uniqueness and durably store current state and history | Contain provider-specific business logic or act as the user interface |
| External services | Supply POS events, deliver email, or receive monitoring information through narrow adapters | Receive database credentials or unrestricted internal data |

## 5. Communication

- Browsers load the React SPA and communicate with the backend over HTTPS.
- Commands, configuration, searches, and analytics use versioned REST APIs.
- Worker queue changes use SSE; reconnecting clients use REST to request missed changes or an authoritative snapshot.
- The simulator and POS adapter submit the same versioned canonical order events.
- POS communication uses verified webhooks where available or controlled polling otherwise.
- The backend uses Prisma transactions and SQL constraints to persist data in PostgreSQL.
- Retryable and scheduled work is placed on a durable job queue and handled by background workers.
- Authentication and report modules call the email provider through a dedicated delivery adapter; production management activation and recovery do not depend on scheduled reports being in scope.
- Every important request or event carries a correlation identifier for tracing.

## 6. Main request flows

### Flow 1: Receive and route an order

1. The simulator or POS adapter verifies and translates a source event.
2. The backend validates the canonical event and applies it idempotently.
3. The order and current logical lines are created or updated in a transaction. Every received source version remains preserved in append-only `INPUT_EVENT.payload_json`, while `ORDER_LINE` keeps the current worker-facing state and increments its version; provider-scoped employee mappings are added only when the later POS module exists.
4. Routing rules split order lines into at most one active station sub-ticket per destination station.
5. The committed sub-tickets are published to connected tablets currently assigned to each destination station.

### Flow 2: Start tablet work, accept, and complete a sub-ticket

1. A worker enters a valid username and PIN or password on a registered tablet and selects any active station type.
2. The backend creates or resumes the worker's bar-level work session and creates the tablet's active station assignment; that employee becomes the tablet default.
3. The tablet displays the complete preview of the next eligible NEW sub-ticket, ordered by `station_available_at` and then sub-ticket ID.
4. The tablet default taps **Accept next as [employee]** once, or a quick switch selects another on-shift worker with another active tablet assignment without re-entering that worker's credential; no sub-ticket selection or details-page step is required.
5. The REST command carries the displayed sub-ticket ID and version. In one PostgreSQL transaction, the backend verifies that it is still first and eligible, then records exactly one responsible employee and the audit context. If the queue changed, it accepts nothing and returns a refreshed preview for a new tap.
6. The accepted sub-ticket remains visible as an accepted-work card on W02. After preparation, that card displays **Finish as [current responsible employee]** with no W03 navigation, employee picker, completion-time quick switch, or worker Undo.
7. The responsible employee presses the named control on W02. The backend permits completion only if that employee still has an open WorkSession and remains responsible; otherwise it keeps the accepted card recoverable and returns the current authoritative state or administrator-reassignment path.
8. The backend records completion once, including the Version 1 identity method, and removes the sub-ticket from active queues. A mistaken completion can be restored only by a permitted manager reopen from M03.

### Flow 3: Investigate operations

1. An administrator or analyst signs in to the management layout.
2. The backend applies role and establishment scope to the request.
3. The user filters the read-only live overview, orders, or analytics.
4. The backend returns permitted aggregates, data-quality warnings, and supporting records.
5. Selecting an order opens its source, routing, worker, change, and completion timeline. Analysts remain read-only; a permitted manager may start reassignment or reopen from that timeline.

### Flow 4: Submit a guest review

1. A guest opens a table QR route on a mobile browser.
2. The backend validates the random table token.
3. The guest submits a rating and optional approved details.
4. The backend validates and stores the review.
5. Matching records the method and confidence, or leaves the review unmatched.

### Flow 5: Send a scheduled report

1. The scheduler creates one report-run job when a report becomes due.
2. A background worker queries a consistent reporting snapshot.
3. The worker generates the report with period, time zone, definitions, sample sizes, and warnings.
4. The email adapter attempts delivery using an idempotent run/recipient key.
5. Success or failure is recorded and failed attempts are retried safely.

## 7. Security boundaries

- The backend is the security boundary for identity, roles, establishment scope, work sessions, tablet/station assignments, validation, workflow transitions, and metric calculations.
- The SPA may hide unavailable routes for usability, but the backend independently authorizes every protected request.
- Each employee row is also that person's Version 1 login identity. `EMPLOYEE` stores the unique username and only credential hashes; roles remain in `EMPLOYEE_ROLE`. Workers use a PIN or password, while management-role employees additionally require a unique email and strong management password.
- The first administrator is created through a secure one-time deployment bootstrap. Later management users use administrator invitation and email-based activation or recovery; there is no public self-registration.
- Worker identity is tied to the person, their open bar-level work session, and the registered tablet's active station assignment; device registration alone is not employee identity.
- Version 1 quick switch does not request the selected worker's PIN or password again. The backend permits it only for an active employee with an open work session and another active tablet assignment, records `QUICK_SWITCH_NO_CREDENTIAL`, and clears the temporary selection after one action.
- The accepted sub-ticket's responsible employee must normally finish it. Ownership changes require an authorized reassignment rather than a worker quick switch.
- The completion control is bound to current responsibility and reads **Finish as [responsible employee]**. Version 1 provides no Finish-time employee picker or second quick switch.
- Completion authorization is checked again by the backend: the named employee must have an open WorkSession and still be responsible when the request is processed.
- The named Finish confirmation records deliberate Version 1 identity confirmation but is not physical proof of who touched the shared tablet. This limitation is explicit and logged through the identity method. There is no worker Undo; a permitted manager must reopen a mistaken completion with a reason.
- Management authentication uses a strong password and a short-lived signed token containing the employee ID and authentication version. The backend checks employee status, token version, and active roles on every protected request. Version 1 can revoke all tokens for one employee by incrementing `EMPLOYEE.auth_version`; individual-device session history is intentionally deferred.
- External source events are untrusted until their source is verified and their payload is validated.
- Public review routes expose no protected order, employee, or management data and are rate-limited.
- Secrets remain in protected runtime configuration or a secret store, never in frontend code, source control, logs, or database records intended for client display.
- PostgreSQL is reachable only by backend and authorized operational processes.
- Workflow and audit events are append-only through normal application operations.

## 8. Failure behavior

| Failure | Required behavior |
|---|---|
| Database unavailable | Reject writes without showing false success, keep clients informed, stop dependent jobs, alert operations, and allow safe retry after recovery |
| Real-time connection lost | Mark worker data stale, block unsafe assumptions, reconnect automatically, and reconcile missed events or load an authoritative snapshot |
| POS/source unavailable | Preserve existing work, retry with backoff, show integration health, and reconcile when the source returns |
| Invalid or duplicate source event | Reject invalid data with a diagnostic record; acknowledge and ignore already-applied duplicates |
| Job queue unavailable | Keep interactive workflow independent where safe, record the health failure, and resume queued work without duplicate effects |
| Email provider unavailable | Keep pending invitation, recovery, or report delivery state; retry safely where appropriate; never claim delivery; and show recoverable status to the user or administrator |
| Tablet action has unknown result | Show the action as pending, prevent duplicate taps, and query the authoritative server state before allowing another transition |
| Analytics data incomplete | Return available results with a visible affected-period warning rather than implying completeness |

## 9. Architecture diagram

```mermaid
flowchart LR
    subgraph Clients["React SPA clients"]
        WT["Worker tablet layout<br/>Login selects station<br/>Logged-in worker is tablet default"]
        MG["Management and analyst analytics layout"]
        GU["Guest mobile review layout"]
    end

    subgraph App["Node.js modular backend"]
        API["REST and real-time endpoints"]
        COVERAGE["Employee credentials and roles,<br/>work sessions, tablet/station assignments"]
        CORE["Orders, routing, sub-ticket responsibility,<br/>reviews, analytics, audit"]
        ADAPTER["Canonical source adapter boundary"]
    end

    subgraph Async["Asynchronous processing"]
        QUEUE["Durable job queue"]
        WORKER["Background workers"]
    end

    SIM["Order simulator"] --> ADAPTER
    POS["Future POS"] -->|"Verified webhook or polling"| ADAPTER
    ADAPTER --> CORE

    WT <-->|"HTTPS REST + SSE(Server Sent Events)"| API
    MG <-->|"HTTPS REST"| API
    GU <-->|"Public HTTPS REST"| API
    API --> COVERAGE
    API --> CORE
    COVERAGE --> CORE

    CORE <-->|"Prisma transactions"| DB[("PostgreSQL")]
    COVERAGE <-->|"Prisma transactions"| DB
    CORE --> QUEUE
    QUEUE --> WORKER
    WORKER <-->|"Read/write through domain rules"| DB
    WORKER --> EMAIL["Email provider<br/>Invitations, recovery, reports"]

    API --> OBS["Monitoring and error reporting"]
    WORKER --> OBS
```

## 10. Decisions and reasons

| Decision | Reason |
|---|---|
| **AD-01: Use one React SPA with three layouts.** | Worker, management, and guest experiences need different navigation but can reuse routing, validation, state handling, and design components without deploying separate frontends. |
| **AD-02: Use a modular monolith first.** | One bar and a small development team do not justify the deployment, network, and debugging cost of microservices; explicit module boundaries preserve a later separation path. |
| **AD-03: Build around a canonical order contract and simulator.** | The system must work before POS access arrives, and POS-specific behavior must not leak into routing, worker workflow, or analytics. |
| **AD-04: Use PostgreSQL with Prisma migrations.** | Orders, line items, users, stations, events, and reviews have strong relationships that benefit from transactions, constraints, indexes, analytical queries, and reproducible schema changes. |
| **AD-05: Keep append-only events plus current state.** | Current state makes queues fast, while immutable history makes timing, investigation, correction, and analytics trustworthy. |
| **AD-06: Use REST plus SSE.** | REST is clear for commands, queries, and reconciliation. SSE efficiently pushes the mostly one-way queue updates to tablets and has simpler reconnect behavior than a bidirectional channel for this use case. |
| **AD-07: Use a durable job queue for reports and integration work.** | Slow or retryable work must not hold open user requests, and retries need idempotency and recorded outcomes. |
| **AD-08: Use one database per bar and no organization hierarchy in Version 1.** | Physical database isolation keeps the first deployment simple. The same schema, migrations, seeds, and application code are reused for later bars without allowing clients to choose a bar database. |
| **AD-09: Keep servers in the POS.** | Bartenders are the operational users of Bar-System; requiring servers to use a second application would duplicate order-entry work and reduce adoption. |
| **AD-10: Store review match method and confidence.** | Table and time evidence can be ambiguous, so the architecture must support uncertain and unmatched reviews instead of creating false employee attribution. |
| **AD-11: Assign tablets to stations at worker login.** | Tablets are reusable station devices rather than permanently fixed to one station type. A validated login creates one active tablet/station assignment and makes that employee the tablet default. |
| **AD-12: Keep the full worker lifecycle on W02 with exclusive responsibility.** | Version 1 avoids a W03 route, line-level ownership, partial completion, and worker Undo. The accepted-work W02 card displays `Finish as [responsible employee]` and is completed only while that employee has an open WorkSession and remains responsible. Exceptional ownership changes use manager reassignment, and mistakes use manager reopen, with history preserved. |
| **AD-17: Defer the broad administrator configuration panel but keep minimal manager recovery now.** | Current M03 provides permission-controlled reassignment and reopen because the worker workflow cannot recover safely without them. Employee, device, routing, integration, audit, report, and settings administration remain later frontend work, with controlled setup procedures until then. |
| **AD-13: Separate worker work sessions from tablet coverage.** | One bar-level work session defines on-shift status, while a time-bounded tablet/station assignment defines active coverage. A one-action quick switch does not create simultaneous coverage. |
| **AD-14: Keep current order lines and preserve raw source events.** | Version 1 avoids a separate order-line revision table. `ORDER_LINE` provides fast current state, while append-only `INPUT_EVENT.payload_json` and related workflow events retain the received source evidence. A normalized revision table can be added later if detailed revision analytics justify it. |
| **AD-15: Add POS connections and external employee mappings only when provider information arrives.** | Version 1 stores source type and available external identifiers for simulator/manual input. Later provider-scoped identities remain separate from authenticated Bar-System accounts and preserve their original names and identifiers. |
| **AD-16: Store UTC plus establishment time rules.** | UTC keeps authoritative times comparable, while an IANA time zone and configurable business-day cutoff provide correct local display, overnight service grouping, and scheduling. |
| **AD-18: Authenticate workers with username plus PIN or password using `EMPLOYEE`.** | A registered tablet identifies the device but not the person. Keeping Version 1 login fields on `EMPLOYEE` avoids separate account/session tables; successful authentication creates the WorkSession. Only the one-action quick switch omits credential re-entry and records that weaker method explicitly. |
| **AD-19: Every active worker may work every active station in Version 1.** | The current bar does not need station-specific worker eligibility, so omitting that table and permission reduces configuration and avoids contradictory filtering. |
