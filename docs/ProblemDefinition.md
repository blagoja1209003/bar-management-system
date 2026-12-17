# Bar Operations and Bartender Workflow System

> Detailed Problem Definition

---

## Document Purpose

This document defines the business problem, required first-version behavior, technical boundaries, priorities, risks, assumptions, and unanswered questions for the Bar-System project.

The product will first be built for one bar. It must nevertheless use modular boundaries and configuration so the same core system can later be deployed in other bars with minimal or no code changes.

## 1. Executive summary

The bar owner wants to improve customer experience by understanding what happens after an order is entered in the existing point-of-sale (POS) system. The POS may record when an order was entered and which server entered it, but it does not provide the complete operational history needed by the bar. Management needs to know when preparation work reached a station, who accepted it, when it was completed, how long each stage took, and where delays occur.

The proposed product is primarily a bartender workflow and bar-operations analytics system. Servers will continue to work in the POS and will not use this application to start, accept, or finish orders. Information about servers may still be imported from the POS and used as operational context, for example to understand order-entry volume, changes, cancellations, and ordering patterns. Bartenders and other preparation employees are the principal users of work mode.

The full system must be operational before the real POS integration is ready. Development will therefore use a stable internal order model and a simulated or manual order source. The bartender workflow, event tracking, administration, analytics, and testing must not depend on a particular POS provider. When POS access becomes available, a provider-specific adapter will translate external POS events into the existing internal model without changing the downstream workflow.

The product has two main authenticated experiences and one public experience:

1. Work mode: one fast W02 tablet workspace used by bartenders to receive, accept, prepare, and complete station work without a separate ticket-details page.
2. Management mode: a secure interface used by the owner, managers, or analysts to inspect read-only live and historical data. Permitted managers can reassign or reopen a ticket from its timeline. A broad administrator configuration panel is deferred to later frontend work.
3. Review mode: a mobile page opened from a table QR code through which guests can submit feedback.

The desired result is a trustworthy event history that helps the owner identify bottlenecks, workload problems, training needs, slow or complex drinks, station issues, and service trends. Metrics must include operational context and must not be treated as unquestionable employee rankings.

## 2. Goals and non-goals

### Primary goals

- Provide a complete bartender workflow before the real POS integration exists.
- Receive orders through a stable internal interface that can initially be fed by a simulator and later by the real POS adapter.
- Route order lines to the correct preparation station.
- Display station work on a touch-friendly tablet in near real time.
- Record authoritative timestamps for order receipt, station availability, acceptance, changes, cancellation, and completion.
- Attribute bartender actions to authenticated employees.
- Give the owner live and historical operational analysis.
- Collect guest reviews through table QR codes and associate them with visits or orders only when the evidence is sufficient.
- Generate and deliver scheduled reports to approved recipients.
- Support the first bar well while keeping stations, routing, roles, menu mappings, and integrations configurable for later reuse.
- Emphasize security, privacy, reliability, testing, observability, and easy debugging.

### Non-goals for the first version

- Replacing POS payment, pricing, tax, receipt, cash, or fiscal functions.
- Requiring servers to use Bar-System to start or complete orders.
- Supporting multiple independent bars in the first production rollout.
- Face recognition or biometric employee authentication.
- Camera-based detection of the number of prepared drinks.
- AI-generated employee scoring or automated employment decisions.
- Guaranteed review-to-order matching based only on timestamps.
- Inventory, payroll, scheduling, reservations, or recipe management unless later approved as separate scope.

## 2.1 MoSCoW priority analysis

### Priority definitions

- MUST HAVE: The system cannot solve the core problem without it.
- SHOULD HAVE: Important, but the first usable version can still operate without it for a limited period.
- COULD HAVE: A useful improvement to include if time and risk permit.
- NOT NOW: Intentionally postponed to protect delivery from uncontrolled growth.

### Must Have

#### Order intake independent of the real POS

- A canonical internal order, line-item, modifier, employee reference, table reference, and timestamp model.
- A manual test tool, simulator, or fake POS adapter capable of creating, updating, cancelling, and replaying orders.
- A documented adapter contract so a real POS connector can later submit the same internal events.
- Idempotency: sending the same source event more than once must not duplicate the logical order or station work.
- Storage of both source timestamps and backend receipt timestamps so integration delay is not confused with bartender performance.

#### Line-level station routing

- Mixed orders must be split at line-item level into no more than one active station sub-ticket per destination station.
- Coffee must be routable to the coffee station.
- Alcoholic and soft drinks must be routable to the bar/drinks station.
- The relationship between the parent order, station sub-ticket, destination station, and order lines must be retained.
- Routing must be configurable rather than embedded throughout the code.
- Cancelled or voided lines must not remain as active work.

#### Bartender work mode

- Tablet-friendly live queue with large touch targets and minimal navigation.
- The queue displays the complete quantity, item, modifier, note, table/order reference, ticket age, and current-state preview of the next eligible new sub-ticket without a pre-accept selection or details-page step.
- One queue-level **Accept next as [proposed employee]** action accepts the whole next station sub-ticket and records authoritative server time, responsible employee, identity method, station, device, ticket, and previous state.
- Version 1 orders new station work by `station_available_at` from oldest to newest, using the sub-ticket identifier as a stable tie-breaker. The backend atomically verifies the displayed next sub-ticket and never silently accepts a different later ticket from a stale tap.
- Accepted work remains on W02, where **Finish as [responsible employee]** records the same audit context and removes the sub-ticket from active work without opening W03.
- Protection against two employees silently claiming the same exclusive work.
- The accepting employee normally finishes the sub-ticket. Another employee may finish only after administrator-controlled reassignment with a reason.
- For accepted work, W02 displays **Finish as [current responsible employee]** on the accepted-work card. Version 1 provides no W03 details page, employee picker, second quick switch, or worker Undo at Finish.
- The backend permits completion only while the named employee has an open WorkSession and remains the sub-ticket's current responsible employee.
- Pressing the named Finish control is deliberate Version 1 identity confirmation, but it is not physical proof of which person touched the shared tablet. This weaker assurance is accepted and the identity method is recorded.
- Minimal administrator reassignment preserves the original acceptance and establishes one new current responsible employee.
- Clear handling of changed, cancelled, stale, or already completed tickets.
- Fast recovery or manager correction when Finish is pressed accidentally.

#### Employee identity and authorization

- Every employee has one login identity stored on their `EMPLOYEE` record, with a unique username, and may have multiple roles through `EMPLOYEE_ROLE`. Separate account and authentication-session tables are not required in Version 1. Every active worker may work at every active station.
- Successful worker login creates or resumes one bar-level work session; an open work session means the employee is on shift.
- At login, a worker enters their username and PIN or password, then selects any active station type for the registered tablet. Successful authentication creates one active tablet/station assignment and makes that employee the tablet default worker.
- An employee may hold only one active default tablet/station assignment at a time. Several tablets may cover the same station with different defaults.
- Version 1 quick switch may select another active employee with an open work session and another active tablet assignment for one new-sub-ticket acceptance without asking them to re-enter their PIN or password.
- The one-action selection does not change coverage or count as simultaneous station work. The identity method is recorded and then cleared.
- Worker PINs and passwords are Version 1 login credentials and are stored only as secure hashes. Stronger per-action reauthentication remains a later enhancement.
- Role-based access separating bartender functions from owner/manager administration.
- Management-role employees use unique email/password credentials. The first administrator is created through a secure one-time bootstrap; later management users are invited, and public self-registration is unavailable.
- Immediate revocation of terminated users and lost devices.
- One establishment per PostgreSQL database. Each later bar receives its own database while reusing the same schema, migrations, and application code.

#### Trustworthy workflow history

- An immutable or append-only workflow event history.
- Current ticket state for fast queue reads, reconcilable with event history.
- Audit events for manual correction, reassignment, cancellation, and configuration changes.
- All timestamps stored in UTC, with the establishment's IANA time zone and configurable business-day cutoff retained for display, reporting, scheduling, and business-day boundaries.
- Correlation identifiers that allow one order to be traced from intake through routing, tablet actions, analytics, and reports.
- Every acceptance, completion, reopen, reassignment, and correction records the employee, device, station, time, prior state, and new state. This preserves the order-to-tablet connection and permits recent completed work to be found and corrected without deleting history.

#### Real-time and recovery behavior

- Server-Sent Events (SSE) deliver near-real-time queue changes from the backend to station tablets.
- Versioned REST APIs handle worker commands, queries, authentication, configuration, and authoritative queue reconciliation.
- Automatic reconnect and synchronization after a tablet sleeps or loses its connection.
- Visible stale, offline, loading, reconnecting, and error states.
- Deterministic server-side validation of every workflow transition.
- A documented manual fallback for service when the system is unavailable.

#### Owner/analyst analytics and later administrator panel

- Secure administrative access.
- Searchable order/ticket timeline for investigation.
- Filtering by date, shift/daypart, station, bartender, server from POS, item, category, table, and order where data exists.
- Core measures including volume, acceptance delay, preparation time, station cycle time, completion rate, cancellation rate, and overdue work.
- Median and percentile results in addition to averages.
- Visible sample size, missing-data indicators, and metric definitions.
- Separation of server/POS-originated facts from bartender actions so the system does not imply that servers used work mode.
- The current frontend design includes the shared management/analyst analytics hub.
- Dedicated employee, station, routing, device, QR, report, integration, audit, settings, and external-mapping administration screens are deferred to later frontend work. Minimal manager reassignment and reopen dialogs are current M03 recovery actions.
- Until that panel exists, critical pilot setup and exceptional operations without a screen require a documented, authorized, auditable operational process.

#### Database and backend integrity

- PostgreSQL storage with enforced relationships, uniqueness constraints, migrations, and indexes for operational queries.
- Node.js backend with modular domain boundaries and Prisma data access.
- Versioned REST APIs for commands, configuration, queries, and reconciliation, plus SSE for live server-to-client updates.
- Validation, permission checks, safe transactions, concurrency controls, and consistent error responses.
- Structured logs, error tracking, health checks, backups, and tested restore procedures.
- Automated unit, integration, and end-to-end tests for the critical workflow.

#### Security and privacy baseline

- Encrypted network communication and protected credentials/secrets.
- Least-privilege roles and authorization on every protected request.
- Secure webhook verification when the POS connector is introduced.
- Rate limiting and abuse protection for public review and authentication endpoints.
- Defined retention rules for employee events, POS data, reviews, logs, exports, and backups.
- A clear policy for how employee monitoring data may be viewed and used.

### Should Have

#### Review collection and responsible matching

- Table-specific QR codes using random, non-sequential public tokens.
- Mobile review page without requiring the guest to install an application.
- Overall score, optional category scores, approved tags, and optional text.
- Review matching that prefers a visit- or receipt-specific token when available.
- Candidate order matching with method and confidence when only table and time evidence exist.
- Ability to leave a review unmatched rather than create a false association.
- Basic anti-spam, moderation, privacy notice, and retention controls.

#### Scheduled reporting

- Report definition containing scope, filters, recipients, schedule, time zone, and format.
- Durable background generation and email delivery.
- Safe retries that do not send the same report repeatedly.
- Delivery history, failure visibility, and secure report access.
- Reporting-period, time-zone, data-completeness, and comparison information inside each report.

#### Operational exception handling

- Advanced handoff, pause states, and multi-worker collaboration beyond the mandatory administrator-controlled reassignment.
- Useful delay reason codes such as out of stock, equipment problem, guest change, or waiting for clarification.
- Manager tools to correct routing or workflow mistakes without deleting history.
- Escalation or visual warning when a ticket is unaccepted or unfinished past an agreed target.
- Device and station health indicators.

#### Reconciliation and POS-readiness

- A reconciliation view comparing imported POS orders with internal orders.
- Storage of diagnostic source events subject to privacy and retention rules.
- Dead-letter handling and controlled replay for failed imports.
- Contract tests and preserved sample payloads for every POS adapter.
- Mapping interfaces for POS menu items, employees, locations, tables, and order statuses.

#### Reusable deployment configuration

- Establishment details, IANA time zone, business-day cutoff, operating hours, stations, routes, roles, targets, tables, and report settings stored as configuration.
- No first-bar names, database identifiers, or business rules hard-coded into general workflow logic.
- Seed/onboarding process capable of creating another bar configuration later.
- One establishment record identifies the bar inside its dedicated database. Clients cannot choose another database or override the deployment's establishment boundary.

### Could Have

- Installable progressive web application behavior for station tablets.
- Audible alerts and configurable priority rules.
- Saved dashboard filters and customizable owner views.
- CSV or spreadsheet exports with appropriate access controls.
- Comparison with a previous shift, day, week, or similar service period.
- Menu-item complexity categories to make preparation comparisons fairer.
- Optional shift records imported from another system or entered by managers.
- Guest review localization for additional languages.
- Review theme tagging and manager response workflow.
- Pickup or table-delivery confirmation as a separate event after preparation.
- More detailed collaboration tracking when several bartenders work on the same ticket.
- Additional stations such as kitchen, service bar, terrace bar, or floor-based routing.
- Temporary station closure and manager-controlled rerouting.
- Carefully designed offline action queue if business testing proves it is necessary and conflict rules can be made safe.

### Not Now

- Face recognition or any other biometric identification.
- Camera or computer-vision counting of prepared drinks.
- Automated proof that the physical drinks match the order.
- AI-generated employee ratings, disciplinary recommendations, or scheduling.
- AI-written performance reports presented without human review and supporting data.
- Predictive staffing, demand forecasting, or automated routing.
- Replacing the POS or processing payment.
- Payroll, employee scheduling, inventory, purchasing, recipes, reservations, loyalty, or customer relationship management.
- A self-service multi-customer SaaS control plane, billing system, or public marketplace of POS connectors.
- Native mobile applications when a tablet web application meets the need.
- Microservices unless measured scale or team boundaries justify their operational cost.

### Priority notes and dependencies

1. The real POS connector is not required for the first internally functioning version, but POS readiness is a MUST. The simulator and adapter contract must exercise the same order lifecycle expected from the POS.
2. Review collection and scheduled reports are classified as SHOULD because bartender workflow and trustworthy event capture solve the central operational problem without them. They remain important product requirements after the core loop is stable.
3. Multi-bar administration and organization hierarchy are NOT required. Every bar uses its own database; reuse is achieved through the same schema, migrations, seed process, modules, and source code.
4. Server accounts in Bar-System are not required. Server identity and order information imported from the POS should be retained as useful context.
5. Any feature that weakens event accuracy, security, or recovery must be deferred even if it appears convenient in a demonstration.
6. Workers authenticate initially with username plus PIN or password. The Version 1 quick switch intentionally omits credential re-entry for one acceptance, is restricted to an active worker with an open session and another active tablet assignment, and records `QUICK_SWITCH_NO_CREDENTIAL`.

## 3. People and responsibilities

### Bartender or barista

The principal work-mode user. The employee enters a username and PIN or password on a registered tablet, selects any active station, views work for that assignment, accepts a complete station sub-ticket, prepares it, and normally marks it complete themselves. The interface must be usable quickly during loud and busy service.

### Server or POS operator

Enters and changes orders in the existing POS. Servers do not use Bar-System to start or finish orders. Their POS identity and actions may be imported for contextual analysis and traceability.

### Owner or general manager

Needs a trustworthy overview of live operations and historical performance. Controls access, approves metric definitions, receives reports, and decides which findings require operational action.

### Shift or location manager

Monitors current service, resolves stuck or incorrectly routed work, records reasons for exceptional delays, and performs audited corrections.

### Analyst

Explores permitted aggregated data and exports but may not be allowed to manage users, devices, integrations, or security settings.

### Guest

Optionally scans a table QR code and provides feedback. The guest must be told what information is collected and whether the review may be associated with a visit.

### Future support user

Version 1 administrators maintain devices and integrations, diagnose failures, replay permitted events, and monitor health. These capabilities remain permission-separated so a restricted support role can later reuse the same administration views without unnecessary employee or guest access.

## 4. End-to-end system flow

### 4.1 Initial configuration

The first establishment and its dedicated database are configured with an IANA time zone, business-day cutoff, operating hours, stations, tables, registered tablets, roles, and reporting preferences. The menu and routing rules are loaded from temporary test data before the POS integration exists.

The initial route model sends coffee to a coffee station and alcoholic or soft drinks to a drinks station. Routing is line-based because one order can contain items prepared in different places.

### 4.2 Simulated order intake before POS access

A development and demonstration adapter produces representative order events: create, add item, change modifier, remove item, void, cancel, transfer, and reopen where relevant. The simulator must reproduce duplicate, delayed, and out-of-order delivery so integration handling is tested rather than assumed.

The backend validates and normalizes each event, stores the source identifier, applies it idempotently, and creates or updates the internal order. No tablet or analytics module should know whether the event came from the simulator or a real POS.

### 4.3 Real POS integration

When POS access becomes available, a provider adapter authenticates webhooks or polling responses and maps them into the same internal contract. Version 1 stores source type and available external identifiers for simulator/manual input. After provider information arrives, the POS module adds provider-connection and external-mapping tables and preserves external order IDs, line IDs, employee/server IDs, table/check references, creation times, modifiers, notes, updates, voids, and cancellations when supplied. `ORDER_LINE` holds the current logical line. Every received source event and raw payload remains append-only in `INPUT_EVENT`, and material worker-facing changes also create workflow events, so Version 1 does not require a separate order-line revision table. External POS employee references remain provider-scoped and may optionally link to internal employees without becoming Bar-System login identities.

The POS source time and Bar-System receipt time are stored separately. POS clock problems or integration latency must not be counted as bartender delay. Repeated events must not create duplicate orders or duplicate station sub-tickets.

### 4.4 Station sub-ticket creation and routing

The order is decomposed into at most one active station sub-ticket per destination station. Each sub-ticket contains the order lines relevant to its station. The parent order can be considered prepared only when all active required station sub-tickets are complete, but that rule must not confuse preparation with table delivery or payment.

For the first bar, one mixed order may create a Coffee sub-ticket and a Drinks sub-ticket. Each responsible employee finishes their own sub-ticket. The parent order is preparation-complete only when all required active sub-tickets finish.

### 4.5 Worker login, tablet assignment, and display

A worker logs in on a registered tablet and selects one active station type for which they are eligible. The backend creates or resumes one bar-level work session, creates one active tablet/station assignment, and makes the logged-in employee that tablet's default worker. Several tablets may cover the same station with different tablet defaults. The actively assigned tablet receives live changes through SSE and reconciles authoritative state through REST. The queue clearly distinguishes new, accepted, delayed, changed, cancelled, and completed work, and shows the complete preparation details of the next eligible new sub-ticket inline.

The backend records when work becomes available to the station.

### 4.6 Acceptance

The worker does not select or open an arbitrary new sub-ticket before acceptance. Version 1 orders eligible NEW work for the station by `station_available_at ASC, id ASC`, and the queue displays the complete preview of the first result. The tablet proposes **Accept next as [tablet default worker]**. If another employee will accept, Version 1 quick switch may select an active worker with an open work session and another active tablet assignment without credential re-entry; the label becomes **Accept next as [selected worker]** for that action only and coverage does not change.

When the worker taps Accept, the REST command includes the displayed sub-ticket identifier and version. In one database transaction, the backend validates the actor and confirms that this displayed sub-ticket is still the first eligible NEW item for the station. If it is, the backend accepts it and records the responsible employee, sub-ticket, identity method, station, device, server time, prior state, new state, and correlation identifier. If the queue changed, it accepts nothing, returns the authoritative next preview, and requires a new deliberate tap. It never silently substitutes a later ticket.

Acceptance creates exclusive responsibility. The accepting employee must normally finish. Another employee may finish only after an authorized administrator reassigns responsibility with a reason while preserving the original acceptance. Advanced handoff and collaboration remain later work.

### 4.7 Preparation, changes, and exceptions

The Version 1 station-ticket current states are `NEW`, `ACCEPTED`, `COMPLETED`, and `CANCELLED`. `REOPENED` is an event that restores a completed ticket to `ACCEPTED`; `VOIDED` is an order-line status, while changed, overdue, and stale are events or display flags rather than additional ticket states.

Changes made in the POS after acceptance must be prominent. Added items, removed lines, modifier changes, table moves, duplicate sends, rush requests, cancellations, and reopened checks need explicit behavior. A ticket already being prepared must never mutate silently.

### 4.8 Completion

After acceptance, the sub-ticket remains visible as an accepted-work card on W02. After physical preparation is finished, that card displays **Finish as [current responsible employee]**. There is no W03 route, employee picker, second quick switch, or worker Undo. The server permits completion only while that employee has an open WorkSession and remains responsible. A different employee requires a permission-controlled manager reassignment from M03. If Finish was mistaken, a permitted manager reopens the ticket from M03 with a reason; the original completion remains and a new `REOPENED` event restores the current state to `ACCEPTED`.

Preparation completion is not the same as pickup, delivery to the table, POS check closure, or payment. Those events should only be added and named separately if the business chooses to measure them.

### 4.9 Review collection

The guest scans a random table QR token and opens a mobile page. A review may contain an overall rating, category ratings, tags, and optional text.

Time-only matching is uncertain. The preferred hierarchy is:

1. A visit- or receipt-specific token from the POS, if available.
2. A temporary table visit/session token.
3. A unique active check for the table inside an approved time window.
4. Candidate orders with a stored confidence score.
5. Unmatched when evidence is insufficient.

Review reports retain the match method and confidence. A review must not automatically be blamed on one bartender or server when several people and stations shaped the experience.

### 4.10 Analysis and reports

Authorized users inspect read-only live queue health, searchable order timelines, volume, acceptance delay, preparation time, station cycle time, cancellations, reassignments, exceptions, review trends, and data quality. Analysts cannot mutate tickets; permitted managers may start reassignment or reopen only from the protected ticket timeline.

Scheduled reports are generated by a durable background worker from a consistent data snapshot. Delivery attempts are logged and retried safely. Reports state the period, time zone, definitions, sample sizes, and any missing or delayed source data.

## 5. Metric definitions

Initial metrics should use consistent event names:

- Integration delay = received_at - source_created_at
- Dispatch delay = station_available_at - received_at
- Acceptance delay = first_accepted_at - station_available_at
- Ticket-level preparation elapsed time = completed_at - first_accepted_at
- Station cycle time = completed_at - station_available_at
- Total observed time = completed_at - source_created_at

Reports must define how cancellations, voids, reopened tickets, reassignments, missing timestamps, test orders, and manual corrections are treated. Reassigned sub-tickets remain ticket-level measurements and must be labeled in employee analysis. The full elapsed duration must not be assigned to one employee as individual work time when responsibility changed. Exact employee intervals require a later explicit handoff/work-interval model.

Use median and 90th/95th percentiles alongside averages. Show sample size and data completeness. Compare similar items and workloads. A complex cocktail during a peak queue should not be treated as equivalent to opening a bottled drink during a quiet period.

Server-related analytics must be described accurately. The system may show who entered an order, volume entered, changes, cancellations, and integration timing, but it must not imply that servers accepted or prepared station work.

## 6. Technical architecture

### Frontend

React provides a tablet-optimized work experience and a management/analyst analytics experience. The public review route is isolated from protected application routes. Work mode may later become an installable progressive web application if device testing shows value.

The frontend will be implemented as a React single-page application (SPA). Client-side routing will provide three role-appropriate layouts within one deployed application: a registered-tablet worker layout, a protected management analytics layout shared by administrators and analysts, and a minimal public guest-review layout. W02 is the complete worker page for preview, acceptance, accepted work, change handling, and Finish; `/work/tickets/:ticketId` and W03 are intentionally removed. Shared components, validation, error handling, and data-access behavior will be extracted from these real pages and reused without maintaining a separate reusable-panels wireframe section.

The broad administrator-only configuration panel is later frontend work. Version 1 nevertheless includes manager-only reassignment and reopen dialogs on M03 because the core workflow requires a safe recovery path. Controlled operational setup is used only for configuration that has no current screen.

Every meaningful view will have a stable client-side route so browser refresh, back and forward navigation, bookmarks, and authorized deep links behave predictably. Route guards will control navigation visibility, while the backend will independently enforce all permissions; hiding a page in the frontend is not considered a security control. Public review routes will remain isolated from authenticated routes. Work mode may later become an installable progressive web application if testing on the barâ€™s tablets demonstrates sufficient value.

### Backend

A Node.js backend exposes versioned REST APIs for commands, configuration, queries, and authoritative reconciliation. Server-Sent Events (SSE) deliver server-to-client queue changes in real time. A durable job queue handles integration processing, reconciliation, analytics aggregation, report generation, and email delivery.

The recommended initial architecture is a modular monolith with explicit modules for:

- accounts, roles, management authentication, and worker identity;
- establishment configuration;
- employees, bar-level work sessions, registered devices, and active tablet/station assignments;
- source/POS adapters;
- menu mapping and routing;
- orders, current logical order lines, append-only source input events, and station sub-tickets;
- workflow and audit events;
- reviews and matching;
- analytics;
- reports and notifications;
- administrator operations and future permission-restricted support.

This is easier to develop, test, deploy, and debug than premature microservices. Modules can later be separated if measured scaling or team ownership requires it.

### Database

PostgreSQL is the selected relational database because the workflow needs strong transactions, constraints, indexing, joins, and analytical queries. Prisma provides version-controlled migrations and type-safe access. Operational tables remain normalized; summary tables or materialized views can be added when measured reporting volume requires them.

Important entities include:

- Establishment, Station, RegisteredDevice, TabletStationAssignment, Table, and future TableQrToken.
- Account, Employee, Role, EmployeeRole, AuthSession, AccountInvitation, PasswordResetToken, and WorkSession.
- InputEvent and, when provider information arrives, SourceConnection, ExternalEmployeeReference, and SourceMenuItemMapping.
- Order, OrderLine, OrderLineRevision, StationSubTicket, TicketLine, RoutingDecision, and CurrentResponsibility.
- WorkflowEvent, Reassignment, ExceptionReason, Correction, AuditEvent.
- Review, ReviewAnswer, ReviewCandidateMatch, ReviewMatchDecision.
- ReportDefinition, ReportRun, DeliveryAttempt, Export.

Each bar has its own PostgreSQL database containing one establishment record. The same schema and migrations are reused for later bars. Version 1 external identifiers are unique within establishment and source-type scope; provider-connection scope replaces that rule when the POS module is added. Times are stored in UTC; the establishment stores its IANA time zone and business-day cutoff. Current state is optimized for reads but remains reconcilable with append-only input, workflow, and audit history.

## 7. Security, privacy, and governance

- Apply least-privilege role-based access to every protected operation.
- Require a unique `EMPLOYEE.username` plus a securely hashed PIN or password for worker login; management roles additionally require a unique email and strong password.
- Restrict Version 1 quick switch to an active worker with an open session and another active tablet assignment, record `QUICK_SWITCH_NO_CREDENTIAL`, clear it after one acceptance, and never let it change coverage.
- Store only adaptive one-way hashes for worker PINs and all passwords; never store plaintext credentials.
- Require authentication-session expiration, device revocation, and multi-factor authentication for sensitive administration where appropriate.
- Encrypt traffic and protect secrets outside source code and tablet storage.
- Verify real POS webhooks cryptographically.
- Audit authentication, access, exports, corrections, configuration, routing, integration replays, and report-recipient changes.
- Minimize guest personal data and clearly explain review processing.
- Define retention and deletion for employee events, source events, reviews, reports, logs, and backups.
- Confirm local labor, workplace-monitoring, privacy, and data-residency rules.
- Keep employee metrics contextual, explainable, access-controlled, and open to correction.

## 8. Reliability and operations

The system must behave predictably during:

- POS or source outage;
- internet or local network outage;
- tablet sleep, disconnection, low battery, or replacement;
- backend deployment or restart;
- duplicate, missing, delayed, and out-of-order events;
- simultaneous employee actions;
- station closure or reassignment;
- database, job queue, or report provider failure.

Clients reconnect automatically and request missed events from a known cursor or receive a complete authoritative snapshot. If offline workflow actions are not supported, the tablet clearly states that it is offline and the bar follows a documented manual process.

Production operations require structured logs, metrics, tracing/correlation IDs, health checks, alerts, integration lag, job queue lag, device status, backups, restore tests, safe database migrations, and support runbooks.

## 9. Testing and debugging

The simulator is a permanent testing asset, not disposable demonstration code. It should produce normal and failure cases without access to the real POS.

Testing includes:

- unit tests for routing, state transitions, permissions, calculations, and review-match scoring;
- database integration tests for constraints, transactions, concurrency, and idempotency;
- adapter contract tests and preserved example payloads;
- end-to-end tests for tablet, administration, reviews, and reports;
- load tests for peak bursts and connected tablets;
- failure/recovery tests for duplicate events, disconnects, retries, and out-of-order changes;
- security tests for cross-establishment access, QR abuse, authentication, and exports;
- migration and backup-restore tests.

Administrators, and a future restricted support role when introduced, must be able to trace a sample order from source receipt through every routing and workflow event to the value shown on a dashboard or report.

## 10. Important under-specified areas

1. Exact POS capabilities The provider, authentication method, API/webhook coverage, sandbox, rate limits, event ordering, available fields, commercial agreement, and storage permissions are unknown.

2. Internal order contract The simulated source and future POS connector need a versioned contract covering create, update, cancellation, identifiers, times, items, modifiers, tables, and server identity.

3. Mixed orders Routing must occur at line level. Treating the whole order as one ticket will send work to the wrong station and distort durations.

4. Review matching Table and time alone cannot guarantee the correct order. Uncertain and unmatched states are necessary.

5. Offline behavior The bar needs an explicit fallback process and a decision on whether offline actions are allowed.

## 11. Recommended delivery sequence

### Delivery Stage 1: workflow discovery

- Observe real service, including rush periods and unusual cases.
- Confirm station layout and bartender collaboration patterns.
- Define the internal order contract, state machine, routing rules, roles, and approved metric dictionary.
- Identify the POS vendor and obtain its integration documentation as early as possible, even though development will not wait for full access.

### Delivery Stage 2: system foundation

- Create the database, migrations, employee accounts, multi-role permissions, management authentication, one-time administrator bootstrap, worker sessions, registered devices, tablet/station assignments, audit events, configuration, monitoring, and deployment process.
- Build the simulator and adapter contract.
- Configure the first bar and its stations without hard-coded business names.

### Delivery Stage 3: minimum operational loop

- Ingest simulated orders idempotently.
- Split and route lines.
- Deliver a live tablet queue.
- Authenticate workers by username and PIN or password, allow any active station selection, create tablet defaults, show the full next-sub-ticket preview, accept it with one **Accept next** tap, and safely finish accepted station work.
- Keep acceptance, accepted work, changed-state handling, and the named Finish action on W02; do not create W03 or worker Undo.
- Support no-extra-credential Version 1 quick switch for one acceptance plus permission-controlled manager reassignment and reopen from M03.
- Handle cancellation, conflict, reconnection, and audited correction.
- Provide a searchable timeline and core dashboard.

### Delivery Stage 4: pilot hardening

- Use the system alongside the current process in the first bar.
- Measure missing, duplicate, delayed, incorrectly routed, and incorrectly completed work.
- Improve tablet usability, health monitoring, alerts, reconciliation, reason codes, and support procedures.

### Delivery Stage 5: POS integration

- Implement the provider adapter against the proven internal contract.
- Map real menu, server, table, and order data.
- Run simulator and real-adapter contract tests.
- Compare POS source records with Bar-System daily during rollout.
- Keep a controlled ability to fall back to the simulator in non-production test environments.

### Delivery Stage 6: reviews and scheduled reporting

- Add table QR feedback with transparent match confidence.
- Add scheduled reports after metric definitions and event completeness are validated.
- Review employee-data and guest-data policies before wider use.

### Phase 7: reusable rollout

- Turn first-bar setup steps into a repeatable onboarding process.
- Deploy a second bar using configuration and a new connection rather than a fork of the code.

## 12. Initial acceptance criteria

- The complete bartender flow works using the simulator before real POS access.
- The same source event delivered repeatedly creates one logical result.
- A mixed order produces at most one correct related sub-ticket per destination station, and the parent order becomes preparation-complete only after all required active sub-tickets complete.
- Worker login creates or resumes one bar-level work session and creates one validated tablet/station assignment with the logged-in tablet default.
- One employee cannot be the default on two active tablet assignments, while a one-action quick switch at another station does not count as coverage.
- Every state change records server time, actor, device, station, old state, new state, and correlation ID.
- The station queue shows the complete oldest eligible new sub-ticket by `station_available_at` and ID without requiring a selection or details-page step.
- With the default worker acting, one tap on **Accept next as [employee]** accepts only the displayed next sub-ticket.
- Two simultaneous acceptance requests cannot claim the same exclusive ticket; the losing request accepts no later ticket and receives a refreshed preview requiring a new tap.
- A no-extra-credential Version 1 quick switch records the selected employee and `QUICK_SWITCH_NO_CREDENTIAL` for one acceptance, clears afterward, and changes no coverage assignment.
- A non-responsible employee cannot finish until an administrator reassigns responsibility with a reason and preserved original acceptance.
- Accepted work remains on W02 and displays **Finish as [responsible employee]** with no W03 navigation or employee picker. Completion succeeds only while that employee has an open WorkSession and remains responsible.
- The named Finish confirmation is deliberate but does not prove who physically touched the tablet; this is an accepted and recorded Version 1 limitation.
- Historical order-line item names, quantities, modifiers, notes, and source identifiers survive later menu or mapping changes.
- Changes and cancellations are prominent and auditable.
- A reconnecting tablet obtains all missed relevant state or a correct snapshot.
- Servers never need to use work mode, and server-derived data is labeled as POS context.
- Cross-establishment access is denied even though only one bar is deployed.
- Dashboard calculations match approved test cases and display data-quality warnings.
- Reviews preserve matching method and confidence and may remain unmatched.
- Scheduled report retries do not create duplicate delivery.
- Backups restore successfully within the agreed recovery target.
- A second bar can later be configured without changing core workflow code.

## 13. Confirmed facts

- The product is primarily for bartenders and bar operations.
- Servers continue using the existing POS and will not start or finish orders in Bar-System.
- Server information may still be imported and analyzed as context.
- The system must be functional before the POS connector is delivered.
- The POS partner is expected to be flexible, so integration will adapt to the established internal contract where possible.
- Coffee and other drinks initially route to different station types selected on registered tablets during worker login.
- The logged-in employee is the default for that tablet; several tablets may cover the same station.
- A worker has one bar-level work session and at most one active default tablet/station assignment.
- Version 1 quick switch does not re-request a PIN or password and does not count as simultaneous station coverage.
- New work is presented as one complete next-sub-ticket preview and accepted through **Accept next as [employee]**; workers do not select or skip arbitrary new sub-tickets.
- Accepted work and **Finish as [responsible employee]** remain on W02; W03 and worker Undo are removed.
- Acceptance is exclusive for the whole station sub-ticket, and the responsible employee normally finishes unless an administrator reassigns it.
- Employee acceptance and completion times and attribution are required.
- Every employee has one Bar-System login identity stored directly on `EMPLOYEE` and may hold multiple roles through `EMPLOYEE_ROLE`.
- Management-role employees use unique email/password credentials; the first administrator is securely bootstrapped and later management users are invited.
- The current frontend retains the shared management/analyst analytics hub and read-only live overview. M03 includes manager-only reassignment and reopen. Dedicated device, employee, configuration, integration, audit, settings, and external-mapping administration screens are deferred; controlled procedures cover only setup operations that have no current screen.
- Owner/analyst administration is required. Scheduled reports are an important SHOULD HAVE module after core metrics are stable.
- Table QR review collection is a SHOULD HAVE module after the core worker workflow.
- The selected stack is PostgreSQL, Node.js, Prisma, versioned REST APIs, SSE, and React.
- The first deployment is for one bar.
- Future reuse across additional bars must require little or no core code change.
- Modularity, security, testability, and debugging ease are priorities.
- AI, face recognition, drink detection, and AI employee/functioning reports are future possibilities, not first-version requirements.

## 14. Assumptions requiring confirmation

- The POS will eventually expose sufficiently complete and timely order events.
- The POS permits the required storage and operational analysis.
- Tablets can run a modern web application and normally have network access.
- A line item has one active preparation station at a time.
- "Finish" initially means preparation complete.
- A modular monolith is acceptable for the first production release.
- Email is required for management invitation and account recovery. Scheduled report email remains a SHOULD HAVE module.
- Management will define a fair employee-data-use policy.

## 15. Final assessment

The first release should prove one complete loop in one bar:

simulated order source -> internal order contract -> line routing -> bartender tablet -> accept/finish event history -> owner analytics

The later POS adapter should replace only the simulated source. The routing, tablet workflow, event history, and analytics should remain unchanged.

