# Requirements and Scope

## Project Goal

Build a reliable bartender workflow and bar-operations analytics system for one bar that records the journey from order intake through station routing, worker acceptance, and preparation completion. The system must operate with a simulated order source before the real POS integration is available, give authorized management users trustworthy and contextual operational insight, and remain modular enough to support additional bars and POS providers without rewriting the core workflow.

## Users

- **Worker — bartender or barista:** Needs a fast, touch-friendly station queue, a bar-level work session, and clear tablet/station identity for accepting, preparing, and completing assigned drink sub-tickets.
- **Administrator — owner or authorized manager:** Needs to configure the bar, manage access, monitor live service, investigate problems, review analytics, and perform audited corrections and exceptional reassignments.
- **Analyst:** Needs read-only or permission-limited access to reliable operational, employee-workload, item, and review analysis.
- **Guest:** Needs a simple mobile page for submitting optional feedback after scanning a table QR code.
- **Server or POS operator:** Continues using the existing POS and does not use Bar-System to start, accept, or finish work; their POS actions may be imported as operational context.
- **Future support user:** Version 1 administrators perform device, integration, audit, and recovery work. These capabilities remain permission-separated so a restricted support role can be added later without separate core pages.

## Functional Requirements

### Order intake and source integration

- **FR-01:** The system shall define a versioned canonical order-event contract that represents order creation, line additions, line changes, line removal, voids, cancellations, transfers, and reopening when those events are available from the source.
- **FR-02:** The canonical contract shall represent the source type, external order identifier, external line identifier, source employee/server identifier, table or check reference, source timestamp, item, quantity, modifiers, notes, and event version or sequence when supplied. A provider-specific source-connection reference is added when the real POS integration is implemented.
- **FR-03:** The system shall include a simulator or fake source adapter that can generate normal, duplicate, delayed, and out-of-order order events without access to a real POS.
- **FR-04:** The simulator shall use the same canonical order-event contract used by future POS adapters.
- **FR-05:** The system shall process source events idempotently so that repeated delivery of the same event does not create duplicate logical orders, lines, tickets, or workflow events.
- **FR-06:** The system shall record the original source timestamp separately from the backend receipt timestamp.
- **FR-07:** Version 1 shall retain the source type and available external identifiers needed to trace simulator or manual input. The later POS module shall additionally retain the provider connection used for each imported record.
- **FR-08:** A POS-specific adapter shall translate source events into the canonical contract without requiring changes to routing, worker workflow, audit history, or analytics modules.
- **FR-09:** A real POS adapter shall authenticate or verify incoming source communication before events are accepted.
- **FR-10:** The system shall record rejected or failed source events with a diagnostic reason and a recoverable status without creating partial workflow data.

### Bar, station, menu, and routing configuration

- **FR-11:** The system shall allow an administrator to configure the bar name, IANA time-zone name, business-day cutoff, operating hours including hours crossing midnight, active status, and other required establishment settings.
- **FR-12:** The system shall allow an administrator to create, edit, activate, and deactivate preparation stations.
- **FR-13:** The system shall allow an administrator to create internal items or categories and map external POS items to them.
- **FR-13A:** Every received source event shall be retained append-only with its raw payload, external identifiers, source version when supplied, source occurrence time, and backend receipt time. Provider connection and mapping references shall be retained when the later POS module supplies them.
- **FR-13B:** Source updates shall update the current `ORDER_LINE` projection and increment its version without changing earlier `INPUT_EVENT`, `WORKFLOW_EVENT`, or `AUDIT_EVENT` evidence. Editing or renaming current internal menu data shall not rewrite stored source-event payloads.
- **FR-14:** The system shall allow an administrator to create and modify routing rules without changing application code.
- **FR-15:** Routing rules shall support sending coffee lines to a coffee station and alcoholic or soft-drink lines to a drinks station.
- **FR-16:** The system shall split a mixed order at line-item level into no more than one active station sub-ticket per destination station.
- **FR-17:** Every station sub-ticket shall retain its relationship to the parent order, destination station, and source order lines it contains.
- **FR-17A:** A parent order shall be considered preparation-complete only when all required active station sub-tickets are complete.
- **FR-18:** Every routing decision shall record the rule and destination station used at the time of routing.
- **FR-19:** Cancelled or voided lines shall not remain as active preparation work.
- **FR-20:** The system shall prevent deactivation of a station when doing so would leave active routing rules without a valid destination, unless the administrator first reroutes or disables those rules.

### Worker identity, device, and session management

- **FR-21:** The system shall require a tablet to be registered and active before it can open a production worker queue.
- **FR-22:** During worker login, the system shall require the employee to enter their unique username and PIN or password, then select any active station type before one active tablet/station assignment is created and the queue opens. In Version 1 every active worker may work at every active station.
- **FR-23:** Successful worker login shall create or resume one bar-level work session; an employee with an open work session is considered on shift.
- **FR-23A:** The employee whose login creates the active tablet/station assignment shall become that tablet's default worker.
- **FR-23B:** An employee shall hold no more than one active default tablet/station assignment in the establishment at a time, although their bar-level work session may remain open when the assignment changes.
- **FR-23C:** Version 1 quick switch shall allow the tablet to select, without re-entering a PIN or password, another active employee who has an open work session and an active assignment on another tablet. All active workers may work at every active station in Version 1.
- **FR-23D:** A quick-switch selection shall apply to one permitted new-sub-ticket acceptance only, shall then be cleared, and shall not change either employee's tablet coverage or count as simultaneous station coverage.
- **FR-23E:** The system shall record the identity-confirmation method used for each worker action so username-plus-PIN/password login, tablet-default actions, and no-extra-credential quick-switch actions remain distinguishable.
- **FR-23F:** In Version 1, only the employee may start or end their own worker work session; an administrator may revoke access or a device but shall not manually start or end another employee's normal work session.
- **FR-24:** The system shall reject worker actions when the username and PIN/password are invalid, or when the employee is inactive, the device is revoked, the work session is closed, or the tablet/station assignment is invalid.
- **FR-25:** The worker interface shall display the tablet's active station, tablet default worker, proposed acting worker, connectivity state, and whether displayed queue data may be stale.
- **FR-26:** An administrator shall be able to revoke a registered tablet and end its active sessions.
- **FR-27:** An administrator shall be able to activate, deactivate, and change the permitted role or scope of an employee.

### Worker queue and ticket lifecycle

- **FR-28:** The system shall show each actively assigned tablet a live station queue containing only sub-tickets currently routed or explicitly reassigned to its selected station.
- **FR-29:** The queue shall display the complete order/table reference, ticket age, item quantities, item names, modifiers, notes, priority when used, and current state of the next eligible new sub-ticket without requiring the worker to select or open it.
- **FR-30:** The worker interface shall visually distinguish at least new, accepted, changed, cancelled, overdue, stale, and completed states where applicable.
- **FR-31:** Version 1 shall determine the next eligible new sub-ticket for a station by ascending `station_available_at`, using the sub-ticket identifier as a stable ascending tie-breaker; a worker shall not select or skip arbitrary new sub-tickets during normal acceptance.
- **FR-32:** The worker shall accept new work through one queue-level control labelled **Accept next as [proposed employee]**. The request shall identify the displayed next sub-ticket and its version, and successful acceptance shall record the sub-ticket, responsible employee, station, device, identity method, authoritative server timestamp, previous state, new state, and correlation identifier.
- **FR-33:** The backend shall atomically verify that the displayed sub-ticket is still the first eligible new sub-ticket for the station before accepting it. Two simultaneous attempts shall not both succeed, and a stale request shall accept no different or later sub-ticket; it shall return the authoritative queue state for a new deliberate tap.
- **FR-34:** The currently responsible employee shall be able to mark the accepted station sub-ticket as preparation-complete.
- **FR-34A:** A worker other than the current responsible employee shall not complete the sub-ticket unless an authorized reassignment first makes that worker responsible.
- **FR-34B:** For an accepted sub-ticket, W02 shall keep the accepted-work card visible and display **Finish as [current responsible employee]** on that page. The worker shall not navigate to a W03 details page, and the interface shall not offer an employee picker, quick switch, or worker Undo at completion.
- **FR-34C:** The backend shall permit completion only when the employee named by the current responsibility has an open WorkSession and remains the sub-ticket's current responsible employee at the time the completion request is processed.
- **FR-35:** When completion is recorded, the system shall record the same actor and audit context required by FR-32 and remove the ticket from the active queue.
- **FR-36:** The system shall treat preparation completion separately from pickup, table delivery, POS check closure, and payment.
- **FR-37:** A ticket changed after display or acceptance shall show the differences and require acknowledgement before the worker continues where the change affects preparation.
- **FR-38:** A cancelled ticket shall be removed from active preparation while retaining its cancellation event and prior workflow history.
- **FR-39:** The system shall not silently overwrite a ticket that has already been accepted when its source order changes.
- **FR-39A:** Station-ticket current state shall use only `NEW`, `ACCEPTED`, `COMPLETED`, and `CANCELLED` in Version 1. `REOPENED` shall be an event that restores `COMPLETED` to `ACCEPTED`; `VOIDED` shall be an `ORDER_LINE.source_status`, and changed, overdue, and stale shall be events or display flags rather than ticket states.
- **FR-40:** A permitted administrator shall be able to reopen or correct an accidentally completed ticket without deleting or rewriting the original completion event.
- **FR-41:** When the worker client reconnects, the system shall provide all missed relevant changes or a complete authoritative queue snapshot.
- **FR-42:** The worker interface and backend shall prevent repeated taps or retries from creating duplicate acceptance or completion actions.
- **FR-43:** When the worker client cannot confirm whether an action succeeded, it shall display the action as pending until the server result is reconciled.

### Authentication and authorization

- **FR-44:** Every employee shall have exactly one login identity stored on their `EMPLOYEE` record with a unique username. Worker login shall use that username with a securely hashed PIN or password; management-role employees shall additionally require a unique email and a strong password for management access. Roles shall remain in `EMPLOYEE_ROLE`.
- **FR-45:** The system shall support account activation or credential setup for invited management users.
- **FR-46:** The system shall provide a secure email-based management-account recovery flow.
- **FR-46A:** The first administrator shall be created through a secure one-time deployment bootstrap; later management users shall be created through administrator-controlled invitations, and public self-registration shall not be available.
- **FR-47:** The system shall allow an employee account to have multiple roles and shall enforce role-based permissions for worker, administrator, analyst, and separately controlled future-support capabilities.
- **FR-48:** Each bar shall run against its own PostgreSQL database. Every protected operation shall use only the establishment configured for that deployment and shall never accept a client-supplied database or establishment boundary as authority.
- **FR-49:** Removing or reducing a user's access shall revoke affected active sessions.
- **FR-50:** The frontend shall hide unavailable routes and actions, but backend authorization shall independently validate every protected operation.

### Administration and operational investigation

The requirements in this section describe required behavior and backend authorization. The current management ticket timeline includes permission-controlled manager actions for reassignment and reopen. The broader administrator-only configuration panel remains a later frontend design; pilot configuration without a screen uses an authorized, documented operational process.

- **FR-51:** The system shall provide authorized management users with a read-only live view of active ticket counts, ticket age, station status, and overdue work.
- **FR-52:** An authorized management user shall be able to filter the read-only live view by station, state, and agreed overdue threshold. The live view itself shall not modify coverage, assignments, or tickets.
- **FR-53:** Authorized management users shall be able to search orders and tickets by available order identifier, table, date/time range, station, worker, POS server, item, category, and state.
- **FR-54:** The system shall display an order and ticket timeline containing source receipt, routing, acceptance, changes, reassignment, correction, cancellation, and completion events where they exist.
- **FR-55:** A permitted administrator shall be able to reassign active sub-ticket responsibility when the responsible employee cannot finish, a session ends unexpectedly, a ticket is stuck, or correction is required; the reason and original acceptance shall remain in history.
- **FR-55A:** A reassignment shall establish one new current responsible employee, who may complete the sub-ticket, without deleting or rewriting the original acceptance.
- **FR-56:** The system shall show missing or delayed source data as a data-quality warning rather than silently treating the data as complete.
- **FR-57:** The system shall provide an integration-health view showing connection status, last successful source event, integration delay, failed events, and reconciliation status.
- **FR-58:** A permitted administrator shall be able to replay a failed source event only after the original failure is recorded and the replay action is audited; the capability shall remain separately permission-controlled for a future restricted support role.
- **FR-59:** The system shall provide a reconciliation result that identifies source orders missing internally, internal orders missing at the source where source lookup permits, and field or status mismatches.

### Analytics

- **FR-60:** The system shall calculate integration delay as `received_at - source_created_at`.
- **FR-61:** The system shall calculate dispatch delay as `station_available_at - received_at`.
- **FR-62:** The system shall calculate acceptance delay as `first_accepted_at - station_available_at`.
- **FR-63:** The system shall calculate ticket-level preparation elapsed time as `completed_at - first_accepted_at`.
- **FR-64:** The system shall calculate station cycle time as `completed_at - station_available_at`.
- **FR-65:** The system shall calculate total observed time as `completed_at - source_created_at`.
- **FR-66:** Analytics shall state how cancelled, voided, reopened, reassigned, test, corrected, and incomplete tickets are included or excluded.
- **FR-67:** Operational analytics shall show volume, completion rate, cancellation rate, overdue count, acceptance delay, preparation time, and station cycle time for the selected scope.
- **FR-68:** Time-based analytics shall show sample size, mean, median, 90th percentile, and 95th percentile.
- **FR-69:** Management users shall be able to filter analytics by date range, daypart or shift where defined, station, worker where permitted, POS server where available, item, category, table, and state.
- **FR-70:** Analytics shall display data-completeness warnings for periods affected by missing events, known integration outages, or invalid timestamps.
- **FR-71:** External POS employee/server identity and POS-originated actions shall be labeled separately from worker acceptance and preparation actions.
- **FR-71A:** When the POS mapping module is implemented, an external POS employee reference shall belong to its provider connection, preserve its original source identifier and name, and may optionally link to an internal employee without becoming an authenticated account or rewriting historical source identity.
- **FR-71B:** When the POS mapping module is implemented, a permitted administrator shall be able to create, change, or remove the optional internal-employee link while preserving the original source identity and link history.
- **FR-72:** Employee-level analytics shall show operational context including handled volume, item mix, station, queue load, exceptions, and sample size.
- **FR-73:** The system shall not present a single context-free employee speed rank as a definitive performance evaluation.
- **FR-74:** Selecting an analytical result shall allow an authorized user to inspect the supporting orders or tickets while retaining the active filters.

### Guest reviews

- **FR-75:** An administrator shall be able to create and revoke a random, non-sequential public QR token for a table.
- **FR-76:** A guest shall be able to open a mobile review form without installing an application or creating an account.
- **FR-77:** The review form shall support an overall score, optional approved category scores or tags, optional text, and a privacy notice.
- **FR-78:** The system shall validate required review input and preserve safe guest input when validation fails.
- **FR-79:** The system shall record the method and confidence used to associate a review with a visit or order.
- **FR-80:** The review matcher shall prefer a visit- or receipt-specific token over table-and-time inference when such a token is available.
- **FR-81:** The system shall permit a review to remain unmatched when available evidence does not meet the approved matching threshold.
- **FR-82:** An unmatched or uncertain review shall not be automatically attributed to one worker or server.
- **FR-83:** The system shall prevent the same review session from creating repeated identical submissions.
- **FR-84:** Authorized management users shall be able to filter reviews by period, rating, table, and match status.

### Scheduled reports and exports

- **FR-85:** An administrator shall be able to define a report's metrics, filters, comparison period, recipients, schedule, local delivery time, time zone, and format.
- **FR-86:** A report definition shall be saved as a draft or activated explicitly.
- **FR-87:** The system shall generate scheduled reports from a consistent data snapshot.
- **FR-88:** A generated report shall state its reporting period, time zone, generation time, sample sizes, metric definitions or definition reference, and known data-quality warnings.
- **FR-89:** Report delivery retries shall not send duplicate copies for the same report run and recipient.
- **FR-90:** The system shall record each report run and delivery attempt with success or failure status.
- **FR-91:** Authorized users shall be able to view the next scheduled run and report-delivery history.
- **FR-92:** When exports are enabled, the system shall apply the requesting user's current permissions and data scope to every exported field and record.

### Workflow history and audit

- **FR-93:** The system shall maintain an append-only workflow event history for every order and ticket state change.
- **FR-94:** The system may maintain current ticket state for fast reads, but that state shall be reconcilable with the workflow event history.
- **FR-95:** The system shall create audit events for authentication changes, role changes, device registration or revocation, routing changes, menu mappings, manual corrections, exports, integration replays, and report-recipient changes.
- **FR-96:** An audit event shall record the actor, authoritative timestamp, action, affected record, correlation identifier, and a safe old/new summary where applicable.
- **FR-97:** Authorized administrators shall be able to search audit history by date, actor, action, and affected record.
- **FR-98:** The system shall not allow normal application operations to edit or delete historical workflow and audit events.

### Single-page application behavior

- **FR-99:** The frontend shall be one React single-page application containing a registered-tablet worker layout and a protected management layout; the Should Have review module shall add a minimal public review layout to the same SPA.
- **FR-100:** Administrators and analysts shall share management analytics pages, with role permissions controlling navigation, visible fields, and available actions.
- **FR-100A:** W02 shall be the complete worker workspace for the normal preparation lifecycle: next preview, **Accept next**, accepted-work cards, changed-state handling, and **Finish as [employee]**. Version 1 shall not require a W03 ticket-details route or worker Undo.
- **FR-100B:** The current frontend design shall exclude a broad administrator-only configuration panel. Employee, station, routing, device, QR, report, integration, audit, settings, and external-mapping views are reserved for the later panel. Shared management/analyst analytics, read-only live monitoring, and permission-controlled manager reassignment/reopen on M03 remain current.
- **FR-101:** Every meaningful view shall have a stable client-side route that supports browser refresh, back/forward navigation, bookmarks, and authorized deep links.
- **FR-102:** The system shall return the SPA entry document for known client-side routes so that refreshing a valid route does not produce a server 404 response.
- **FR-103:** When the Should Have review module is enabled, public guest-review routes shall remain accessible without an authenticated management or worker session and shall not expose protected application data.
- **FR-104:** Loading, empty, filtered-empty, validation-error, permission-denied, not-found, offline, reconnecting, stale, concurrent-change, unsaved-change, save-failed, session-expired, and success states shall be designed for every applicable frontend view.

## Non-Functional Requirements

### Performance and responsiveness

- **NFR-01:** Under the approved pilot load profile, at least 95% of canonical new-ticket events accepted by the backend shall become visible on an online destination tablet within 2 seconds.
- **NFR-02:** Under the approved pilot load profile, at least 95% of online acceptance and completion commands shall return a confirmed or rejected result within 1.5 seconds.
- **NFR-03:** Management list and dashboard requests for a 31-day period shall return their first usable result within 3 seconds for at least 95% of requests under the approved pilot load profile.
- **NFR-04:** Search and analytics endpoints shall use bounded pagination or result limits and shall not return an unbounded operational dataset in one response.
- **NFR-05:** Report generation and large exports shall run outside interactive web requests and shall expose progress or final status.

### Reliability and recovery

- **NFR-06:** A confirmed acceptance, completion, cancellation, correction, or routing change shall survive an application-process restart without being lost or applied twice.
- **NFR-07:** After network connectivity returns, an online worker client shall reconnect automatically and begin queue reconciliation within 5 seconds.
- **NFR-08:** Queue reconciliation shall either apply every missed relevant event once or replace local queue state with an authoritative snapshot.
- **NFR-09:** The system shall produce the same logical result when a supported source event sequence is replayed from the last confirmed checkpoint.
- **NFR-10:** All state-changing operations shall be transactional or compensating so that a failed operation does not leave a ticket in an undocumented partial state.
- **NFR-11:** The production deployment shall provide automated backups and shall complete a documented restore test before pilot launch and at the agreed recurring interval.
- **NFR-12:** The team shall document a manual bar-service fallback for worker-queue unavailability before the pilot begins.

### Security

- **NFR-13:** All production network communication shall use TLS 1.2 or later.
- **NFR-14:** Worker PINs and all passwords shall be stored only as hashes produced by an approved adaptive one-way password-hashing algorithm; plaintext or reversibly encrypted credentials are prohibited.
- **NFR-15:** Authenticated browser sessions shall use secure, HTTP-only cookies or an equivalently protected session mechanism and shall not store reusable management credentials in browser local storage.
- **NFR-16:** Every protected backend operation shall perform server-side authentication, role authorization, and establishment-scope validation.
- **NFR-17:** Security tests shall demonstrate that requests cannot select another bar's database or bypass the deployment's configured establishment by changing route, query, or body identifiers.
- **NFR-18:** Secrets, POS credentials, signing keys, and email-provider credentials shall not be committed to source control or stored in tablet-readable application code.
- **NFR-19:** POS webhooks shall be rejected when their signature or equivalent source-authentication proof is absent or invalid.
- **NFR-20:** Public review and authentication endpoints shall have configurable rate limits and shall return a recoverable response when a limit is exceeded.
- **NFR-21:** Revoking a user or device shall prevent creation of new authenticated actions with its existing credentials or session.

### Privacy and governance

- **NFR-22:** The system shall collect only guest personal data explicitly approved for the review purpose.
- **NFR-23:** Retention periods shall be configurable by data category for source events, workflow events, employee analytics, reviews, exports, reports, logs, and backups.
- **NFR-24:** Employee-level metrics, review text, and exports shall be visible only to roles explicitly granted those permissions.
- **NFR-25:** Analytics and reports shall display known completeness limitations and shall not silently convert an uncertain review match into a confirmed attribution.
- **NFR-26:** Biometric or camera-derived employee data shall not be collected in Version 1.

### Accessibility and usability

- **NFR-27:** Worker controls used during ticket preparation shall provide a touch target of at least 44 by 44 CSS pixels.
- **NFR-28:** The frontend shall meet WCAG 2.2 Level AA for applicable web content, excluding documented third-party limitations outside project control.
- **NFR-29:** Status meaning shall not rely on color alone; each critical state shall also use text, iconography, shape, or another non-color indicator.
- **NFR-30:** When the tablet default worker acts and no exception is present, acceptance shall require one deliberate tap from W02 with no prior ticket selection or details-page navigation. Completion shall require one deliberate tap on the accepted-work W02 card with no W03 navigation. Quick switch may add identity selection before acceptance.
- **NFR-31:** The guest review flow shall remain usable at viewport widths from 320 CSS pixels upward.
- **NFR-32:** The worker interface shall be tested at the exact tablet models, browsers, orientation, lighting, and typical interaction distance chosen for the pilot.
- **NFR-33:** Every form shall identify invalid fields, retain safe valid input, and provide a retry, correction, or clear exit path.

### Maintainability and reuse

- **NFR-34:** Source/POS adapters shall depend on the canonical order contract and shall not import or call worker-interface or analytics implementation details.
- **NFR-35:** Routing, identity, order workflow, reviews, analytics, reports, and integrations shall be implemented as explicit modules with documented responsibilities.
- **NFR-36:** First-bar names, station identifiers, table identifiers, menu identifiers, IANA time zone, business-day cutoff, routing choices, and report recipients shall be stored as configuration rather than hard-coded application logic.
- **NFR-37:** A second bar shall be configurable through a repeatable seed or onboarding process without forking the application source code.
- **NFR-38:** Database schema changes shall use version-controlled Prisma migrations that can be applied consistently to an empty database and the supported previous schema version.
- **NFR-39:** Critical domain logic shall use injected or controllable clock, source adapter, identifier, and delivery boundaries so that it can be tested deterministically.

### Testability and observability

- **NFR-40:** Continuous integration shall run automated unit, database integration, adapter contract, and critical end-to-end workflow tests before a release is accepted.
- **NFR-41:** Tests shall cover routing, state transitions, permission boundaries, idempotency, concurrent acceptance, metric calculations, review matching, and reconnect reconciliation.
- **NFR-42:** Production logs shall be structured and include a correlation identifier for source ingestion, workflow commands, scheduled jobs, and report delivery.
- **NFR-43:** Logs shall not contain plaintext passwords, authentication tokens, POS secrets, or review data not approved for logging.
- **NFR-44:** Health monitoring shall expose application, database, real-time connection, job-queue, integration-lag, and report-delivery status.
- **NFR-45:** Authorized administrators, and a future restricted support role when introduced, shall be able to trace a sampled order from source receipt to routing, worker events, analytics inputs, and report output using recorded identifiers.

### Time and data integrity

- **NFR-46:** Authoritative timestamps shall be generated by the backend for internal workflow actions and stored in UTC.
- **NFR-47:** The establishment IANA time zone and business-day cutoff shall be stored separately from UTC timestamps and used for display, scheduled delivery, daypart, and business-day calculations.
- **NFR-48:** Version 1 external identifiers shall have uniqueness constraints within establishment and source-type scope. When provider connections are introduced, POS external identifiers shall instead be unique within their provider-connection scope.
- **NFR-49:** Relational constraints shall prevent ticket lines from referencing orders, stations, or establishments outside their valid scope.


## Constraints

- **C-01:** The frontend must be implemented as a React single-page application.
- **C-02:** The backend must use Node.js, Prisma, versioned REST APIs for commands and request/response data, Server-Sent Events (SSE) for live server-to-client updates, and PostgreSQL as its relational database.
- **C-03:** Version 1 must be designed, tested, and deployed for one establishment. Each additional bar receives its own PostgreSQL database and deployment configuration.
- **C-04:** The schema, migrations, seeds, and application modules must be reusable for another bar without a source-code fork; cross-bar queries and organization hierarchy are outside Version 1.
- **C-05:** The complete worker workflow and core analytics must function before the real POS integration is available.
- **C-06:** A simulator must stand in for the unavailable POS and use the same canonical contract expected from the later POS adapter.
- **C-07:** Servers must continue using the POS and must not be required to use Bar-System to start, accept, or complete orders.
- **C-08:** Worker mode must be usable on shared station tablets.
- **C-09:** Live station queues must receive server-to-client change notifications through SSE and reconcile authoritative state through REST APIs.
- **C-10:** The first deployment should use a modular monolith unless measured scale or independent team ownership justifies services.
- **C-11:** The first release must not replace the POS or perform payment, tax, receipt, cash, or fiscal functions.
- **C-12:** Use of employee monitoring data must follow an approved business policy and applicable labor and privacy requirements before production use.
- **C-13:** The current frontend must provide permission-controlled manager reassignment and reopen actions from the ticket timeline, but it must not depend on a broad administrator configuration panel. Pilot configuration that lacks a screen must use a documented, authorized, auditable operational process until that panel is implemented.

## Version 1 Scope

### Must Have

- **MS-01:** Canonical, versioned order-event contract and simulator covering create, change, cancellation, duplicate, delayed, and out-of-order events. Related requirements: FR-01–FR-07.
- **MS-02:** Idempotent source ingestion with separate source and receipt timestamps. Related requirements: FR-05–FR-07.
- **MS-03:** Configurable bar, stations, internal menu mapping, and line-level routing. Related requirements: FR-11–FR-20.
- **MS-04:** Registered tablet, username-plus-PIN/password worker login, any-active-station selection, one bar-level work session, one active default tablet assignment, and recorded identity method. Related requirements: FR-21–FR-27.
- **MS-05:** Live station queue showing the complete next-sub-ticket preview and deterministic FIFO position without a pre-accept selection step. Related requirements: FR-28–FR-31.
- **MS-06:** Safe one-tap **Accept next** behavior, atomic queue validation, exclusive responsible employee, and named same-worker completion on the same W02 page without a W03 route or Finish-time employee picker. Related requirements: FR-32–FR-36, FR-42–FR-43, and FR-100A.
- **MS-07:** Prominent source changes and cancellations with no silent mutation. Related requirements: FR-37–FR-39.
- **MS-08:** Audited correction or reopen for mistaken completion. Related requirement: FR-40.
- **MS-09:** Automatic reconnect and authoritative queue reconciliation. Related requirement: FR-41 and NFR-07–NFR-10.
- **MS-10:** Management authentication, worker/admin/analyst permissions, and establishment isolation. Related requirements: FR-44–FR-50.
- **MS-11:** Read-only live service monitor, order search, complete ticket timeline, and permission-controlled manager reassignment/reopen actions. Related requirements: FR-40 and FR-51–FR-56.
- **MS-12:** Core operational analytics with explicit definitions, medians, percentiles, sample sizes, filters, and data-quality warnings. Related requirements: FR-60–FR-74.
- **MS-13:** Append-only workflow and administrative audit history. Related requirements: FR-93–FR-98.
- **MS-14:** React SPA with a complete W02 worker workspace, shared management/analyst analytics layout, stable current client routes, recoverable page states, and an extension point for the Should Have public review layout. Related requirements: FR-99–FR-102 and FR-104.
- **MS-15:** Relational constraints, migrations, security baseline, backups, tests, logs, health monitoring, and traceability. Related requirements: NFR-06–NFR-26 and NFR-34–NFR-49.
- **MS-16:** POS-readiness through a replaceable adapter boundary and canonical contract, while provider-connection and external-mapping persistence are added when provider information arrives. Related requirements: FR-08–FR-10, FR-13, and NFR-34.
- **MS-17:** Minimal administrator-controlled active sub-ticket reassignment with a required reason, retained original acceptance, and one new responsible employee. Related requirements: FR-55–FR-55A and FR-93–FR-98.

### Should Have

- **SH-01:** Table QR review collection with public SPA layout, mobile form, privacy notice, duplicate protection, and responsible matching. Related requirements: FR-75–FR-84 and FR-103.
- **SH-02:** Scheduled report definition, consistent generation, safe email delivery, and delivery history. Related requirements: FR-85–FR-91.
- **SH-03:** Advanced worker handoff, pause states, detailed delay reason codes, and multi-worker collaboration beyond the Must Have administrator reassignment. Related requirements: FR-55–FR-55A and FR-93–FR-98.
- **SH-04:** Integration-health and reconciliation views with controlled replay for failed events. Related requirements: FR-57–FR-59.
- **SH-05:** Device-health indicators and warnings for unaccepted or unfinished work beyond configured targets.
- **SH-06:** Repeatable configuration or seed process proving that a second bar can be onboarded without a source-code fork. Related requirements: NFR-36–NFR-37.

### Later Administrator Frontend Design

- **P2-01:** Dedicated administrator-only panel for employees/access, stations, routing, devices, QR/table configuration, scheduled reports, integration health, audit history, establishment settings, and external POS employee mappings. The current manager timeline actions for reassignment and reopen remain the Version 1 recovery path. Related requirements: FR-27, FR-57–FR-59, FR-71B, FR-75, FR-85–FR-91, and FR-95–FR-97.
- **P2-02:** The later panel shall reuse the existing backend authorization, establishment scope, audit history, and configuration rules rather than introduce a second administration system.

### Could Have

- **CO-01:** Installable progressive web application behavior for station tablets.
- **CO-02:** Audible station alerts and configurable priority rules.
- **CO-03:** Saved dashboard filters and customizable owner views.
- **CO-04:** Permission-filtered CSV or spreadsheet exports. Related requirement: FR-92.
- **CO-05:** Previous-period comparisons for shifts, days, or weeks.
- **CO-06:** Menu-item complexity categories for fairer comparisons.
- **CO-07:** Optional shift records entered by managers or imported from another system.
- **CO-08:** Guest-review localization, theme tagging, and manager-response workflow.
- **CO-09:** Separate pickup or table-delivery confirmation after preparation completion.
- **CO-10:** Detailed collaboration tracking when multiple workers prepare one ticket.
- **CO-11:** Additional preparation-station types and temporary station closure with rerouting.
- **CO-12:** Offline worker action queue, only after conflict and reconciliation rules are approved and tested.

### Not Now

- **NN-01:** Face recognition or other biometric employee identification.
- **NN-02:** Camera or computer-vision drink counting.
- **NN-03:** Automated proof that physical drinks match an order.
- **NN-04:** AI employee ratings, disciplinary recommendations, or automated scheduling.
- **NN-05:** AI-written operational or employee reports presented without human review and supporting evidence.
- **NN-06:** Predictive staffing, demand forecasting, or automated station routing.
- **NN-07:** POS replacement, payment processing, taxes, receipts, or cash management.
- **NN-08:** Payroll, employee scheduling, inventory, purchasing, recipes, reservations, loyalty, or CRM.
- **NN-09:** Self-service multi-customer SaaS administration, subscription billing, or a public connector marketplace.
- **NN-10:** Native mobile applications while the responsive SPA meets the requirement.
- **NN-11:** Microservices without measured scaling or ownership justification.
- **NN-12:** Multi-bar portfolio dashboards in the first production rollout.

## Acceptance Criteria

- **AC-01 (FR-01–FR-04):** Given that the real POS is unavailable, when the simulator submits a valid canonical new-order event, then the system creates the internal order and routes its lines through the same ingestion boundary intended for a future POS adapter.
- **AC-02 (FR-05):** Given one source event with the same establishment, source type, external event identifier, and version, when it is delivered three times, then the system stores one input event, produces one logical source-event effect, and creates no duplicate order line, ticket, or workflow transition.
- **AC-03 (FR-06):** Given a source-created time that is earlier than backend receipt, when the event is stored, then both timestamps remain independently queryable and analytics calculate integration delay from those two fields.
- **AC-04 (FR-16–FR-18):** Given one order containing coffee and alcoholic drink lines, when routing is applied, then one coffee-station sub-ticket and one drinks-station sub-ticket are created, both reference the same parent order, and no second active sub-ticket exists for either destination.
- **AC-05 (FR-19):** Given an active line that is later voided or cancelled, when the source change is processed, then the line no longer appears as active preparation work and its cancellation history remains visible.
- **AC-06 (FR-21–FR-24):** Given a registered active tablet and an active employee, when the employee enters a valid unique username with their PIN or password and selects any active station, then one bar-level work session and one active tablet/station assignment exist, the employee becomes that tablet's default, and the correct queue opens; invalid credentials or conflicting assignments remain inaccessible with recovery guidance.
- **AC-07 (FR-28–FR-31):** Given one or more valid new sub-tickets routed to a station, when an authorized worker opens its queue, then the oldest eligible sub-ticket by `station_available_at` and sub-ticket ID is shown as a complete inline preview containing order/table reference, age, quantities, items, modifiers, notes, and current state without a ticket-selection step.
- **AC-08 (FR-32):** Given Peter is the tablet default and the displayed preview is still the next eligible sub-ticket, when Peter taps **Accept next as Peter** once, then that displayed sub-ticket becomes Peter's exclusive responsibility and the system records the employee, station, device, identity method, server time, prior state, new state, sub-ticket, and correlation identifier.
- **AC-09 (FR-33):** Given two authorized tablets display the same next eligible sub-ticket and both submit acceptance concurrently, when both requests complete, then exactly one succeeds; the other accepts no later ticket, receives the authoritative refreshed next preview, and requires a new deliberate tap.
- **AC-10 (FR-34–FR-36, FR-100A):** Given Marc is the current responsible employee for an accepted sub-ticket and has an open WorkSession, when W02 displays its accepted-work card, then the control reads **Finish as Marc** with no W03 navigation, employee picker, quick switch, or worker Undo; when completion is processed while Marc remains responsible and on shift, it is recorded once, leaves active work, and does not mark the POS check as paid or delivered. If Marc's session is closed, responsibility changed, or another worker attempts completion without prior reassignment, the request is rejected and the accepted card remains recoverable on W02.
- **AC-11 (FR-37–FR-39):** Given an accepted ticket whose modifier changes, when the source update arrives, then the worker sees the old/new difference and cannot unknowingly continue with silently replaced instructions.
- **AC-12 (FR-38):** Given an active ticket that is cancelled, when the cancellation arrives, then all connected destination tablets remove it from active work and retain a visible cancellation record.
- **AC-13 (FR-40):** Given a mistakenly completed ticket, when a permitted administrator reopens it with a reason, then the original completion remains in history and a separate reopen/correction event becomes visible.
- **AC-14 (FR-41, NFR-07–NFR-09):** Given a tablet disconnects while relevant ticket changes occur, when connectivity returns, then the client automatically obtains every missed change once or replaces its state with a correct authoritative snapshot.
- **AC-15 (FR-42–FR-43):** Given a worker presses Finish repeatedly while the first request is pending, when the server result arrives, then no more than one completion event exists and the client shows the confirmed state.
- **AC-16 (FR-47–FR-50):** Given worker, analyst, and administrator test accounts plus separately configured future-support capabilities, when each attempts protected routes and actions, then only explicitly permitted capabilities succeed on both frontend navigation and backend enforcement.
- **AC-17 (FR-48, NFR-17):** Given two isolated test deployments with separate databases, when a user from the first bar substitutes identifiers from the second bar in a route, query, or request body, then the first backend returns no protected second-bar record and performs no mutation in either database.
- **AC-18 (FR-51–FR-54):** Given active and historical tickets, when an authorized management user filters live service or searches orders, then the live view remains read-only and matching results open a timeline containing every recorded source, routing, worker, change, and completion event in timestamp order.
- **AC-19 (FR-56, FR-70):** Given a known source outage in the selected analytical period, when a dashboard or report is opened, then it displays the affected period and a data-completeness warning.
- **AC-20 (FR-60–FR-68):** Given an approved fixed test dataset, when analytics are calculated, then integration, dispatch, acceptance, ticket-level preparation using `first_accepted_at`, station-cycle, and total-observed durations plus mean, median, 90th, and 95th percentiles match the expected test values.
- **AC-21 (FR-71–FR-73):** Given an order entered by a server and prepared by a worker, when employee analytics are viewed, then POS entry is labeled as a source/server action, preparation is attributed to the worker, operational context is shown, and no definitive context-free speed rank is displayed.
- **AC-22 (FR-74):** Given active analytics filters, when an authorized user opens supporting orders and returns, then the filters and analytical scope are retained.
- **AC-23 (FR-75–FR-78):** Given a valid table QR token, when a guest submits a valid review, then the review is accepted without account creation and a confirmation state is displayed.
- **AC-24 (FR-79–FR-82):** Given a review with multiple possible table orders inside the matching window, when matching runs, then the review stores candidate evidence and confidence or remains unmatched; it is not recorded as a confirmed employee attribution.
- **AC-25 (FR-83):** Given one completed review session, when the same submission is repeated, then no duplicate review is created and the prior confirmation is shown or returned.
- **AC-26 (FR-85–FR-88):** Given a valid report definition, when its schedule becomes due, then one report is generated with the configured scope, period, time zone, sample size, and data-quality information.
- **AC-27 (FR-89–FR-91):** Given a report delivery attempt times out after the provider accepted it, when retry processing occurs, then the report run records the delivery state and does not intentionally send more than one copy to the same recipient.
- **AC-28 (FR-93–FR-98):** Given a workflow or audited configuration change, when a normal application user attempts to modify or delete its historical event, then the operation is rejected and the original event remains queryable.
- **AC-29 (FR-99–FR-103):** Given a valid authorized client route, when the user opens it directly or refreshes the browser, then the SPA loads the correct layout and view; an unauthorized user is redirected to a permitted recovery or access-denied state.
- **AC-30 (FR-104, NFR-33):** Given validation, empty results, permission denial, lost connectivity, stale data, a concurrent update, or save failure, when the state occurs on an applicable page, then the page explains the state, preserves safe user input, and provides retry, correction, navigation, or clear exit.
- **AC-31 (NFR-01–NFR-03):** Given the approved pilot load test profile, when the performance suite runs, then measured 95th-percentile ticket delivery, workflow-command, and 31-day management-response times meet their stated thresholds.
- **AC-32 (NFR-13–NFR-21):** Given production-equivalent security configuration, when transport, authentication, authorization, session, secret, webhook, rate-limit, and revocation tests run, then each prohibited insecure behavior is rejected.
- **AC-33 (NFR-27–NFR-33):** Given supported tablet and mobile viewport tests, when critical worker and guest flows are evaluated, then touch targets, keyboard use, labels, state indicators, validation, and contrast meet the documented accessibility requirements.
- **AC-34 (NFR-38, NFR-40–NFR-41):** Given an empty test database and the supported previous schema, when continuous integration applies migrations and runs the required suites, then both databases reach the intended schema and all critical tests pass.
- **AC-35 (NFR-11):** Given the latest production-equivalent backup, when the documented restore procedure is executed before pilot launch, then the restored system passes data-integrity and critical-workflow checks within the approved recovery target.
- **AC-36 (NFR-42–NFR-45):** Given a sampled source event, when an authorized administrator or future restricted support user searches by its correlation or external identifier, then they can trace ingestion, routing, workflow actions, analytical inclusion, and report delivery without exposing prohibited secrets.
- **AC-37 (NFR-36–NFR-37):** Given a clean database and deployment configuration for a second test bar, when the same migrations and onboarding process run, then its stations, tables, routes, devices, and users can be created without changing or forking core application source code.
- **AC-38 (FR-23A–FR-23E, FR-32–FR-33):** Given Peter used his username and PIN/password to become the default on a coffee tablet and Marc has an open work session plus another active tablet assignment, when Marc is selected without re-entering his credential and taps **Accept next as Marc**, then the backend validates Marc's session and atomically accepts only the displayed next eligible sub-ticket, records Marc and `QUICK_SWITCH_NO_CREDENTIAL`, leaves both coverage assignments unchanged, and resets the next proposed actor to Peter.
- **AC-39 (FR-23B):** Given an employee already has one active default tablet/station assignment, when a second login attempts to make that employee the default on another tablet, then the system requires the previous assignment to end or rejects the conflict; a one-action quick switch does not trigger this restriction.
- **AC-40 (FR-13A–FR-13B):** Given an imported order line, a later source modifier change, and a later internal menu rename, when its history is inspected, then separate append-only `INPUT_EVENT` payloads show both received source versions, the current `ORDER_LINE` shows the accepted latest projection and incremented version, and the menu rename has changed neither stored source payload.
- **AC-41 (FR-34A, FR-55–FR-55A):** Given Marko accepted a sub-ticket, when another worker attempts to finish without reassignment, then completion is rejected; when a permitted administrator reassigns it with a reason, the new responsible employee may finish and Marko's original acceptance remains visible.
- **AC-42 (FR-11, NFR-46–NFR-47):** Given an establishment with an IANA time zone, a business-day cutoff, and operating hours crossing midnight, when activity is displayed or grouped, then UTC timestamps remain unchanged and the correct local business day is used.
- **AC-43 (FR-23F):** Given an administrator and another employee's open normal work session, when the administrator attempts to start or end that session through Version 1 management operations, then the action is unavailable or rejected; account or device revocation remains separately permitted.
- **AC-44 (FR-44–FR-46A):** Given an empty production-equivalent deployment, when the secure one-time bootstrap creates the first administrator, then that employee row contains the required hashed management credentials; a second bootstrap is rejected, and later management users require administrator invitation and email-based activation or recovery using single-use token hashes stored on their employee row and recorded in `AUDIT_EVENT`.
- **AC-45 (future FR-71–FR-71B):** Given the later POS mapping module and one provider-scoped employee reference, when an administrator links it to an internal employee and later changes or removes that link, then historical orders retain the original POS identifier and name, link history remains traceable, and the external identity never becomes an authenticated account by itself.
- **AC-46 (FR-100A):** Given a worker accepts the next sub-ticket on W02, when acceptance succeeds, then W02 immediately shows it as accepted/in progress with the named Finish control and the browser does not navigate to `/work/tickets/:ticketId`.
- **AC-47 (FR-40, FR-55–FR-55A, FR-100B, C-13):** Given the Version 1 frontend, when its route and page inventory is inspected, then the management ticket timeline provides permission-controlled manager reassignment and reopen actions, the live monitor remains read-only, no broad administrator configuration panel is required, and every necessary pilot setup operation without a screen has a documented authorized procedure.

## Assumptions

- **A-01:** The POS provider will eventually expose sufficiently complete order and line-item events for the required workflow.
- **A-02:** The POS provider will permit Bar-System to store and analyze the agreed order, employee-reference, and table/check data.
- **A-03:** The POS partner will map or adapt its integration to the canonical contract where technically possible.
- **A-04:** Pilot tablets will run a supported modern browser and usually have network connectivity.
- **A-05:** Each order line has one active preparation destination at a time, and one order has at most one active sub-ticket per destination station in Version 1.
- **A-06:** Workers initially authenticate with a username and PIN or password. A quick switch intentionally does not request that credential again, records `QUICK_SWITCH_NO_CREDENTIAL`, and remains a weaker one-action identity confirmation.
- **A-06A:** Version 1 accepts that pressing **Finish as [responsible employee]** on a shared tablet is deliberate confirmation but not physical proof that the named employee touched the device. The identity method is recorded, and stronger Finish-time confirmation remains a later security improvement.
- **A-07:** "Finish" means preparation is complete; it does not mean the drink was collected, delivered, paid for, or consumed.
- **A-08:** The deployment environment will provide a supported PostgreSQL version, durable storage, and the access needed for automated backups and restore tests.
- **A-09:** A modular monolith is acceptable for the first production deployment.
- **A-10:** Administrators create accounts with unique usernames, workers use a PIN or password, and management users use a strong password plus a unique email. Public self-registration is unavailable.
- **A-11:** Guests can submit reviews without a guest account.
- **A-12:** Email is the first scheduled-report delivery channel.
- **A-13:** Management will approve a metric dictionary before analytics are used for employee decisions.
- **A-14:** Management will define and communicate an employee-data-use policy before production use.
- **A-15:** Reviews and scheduled reports may follow the core bartender workflow if delivery time requires prioritization.
- **A-16:** Each bar uses a separate PostgreSQL database and one establishment record. The same schema, migrations, and application code are reused for later bars; Version 1 has no organization hierarchy or cross-bar query surface.
- **A-17:** Manager reassignment and reopen are available from the protected ticket timeline. The team accepts a documented operational setup process only for configuration that remains without a dedicated screen.

## Open Questions

### Business and pilot success

- **OQ-01:** Which owner decisions must the first management overview directly support?
- **OQ-02:** What current baseline and target measures define a successful pilot?
- **OQ-03:** Who owns bar configuration, device support, correction review, and integration alerts during service?
- **OQ-04:** What exact pilot load profile—peak orders and lines per minute, tablets, connected workers, management users, and stored history—must performance testing use?

### POS and canonical events

- **OQ-05:** Which POS vendor, product version, and commercial integration agreement apply?
- **OQ-06:** Does the POS provide webhooks, polling APIs, or both?
- **OQ-07:** Which create, update, void, cancel, transfer, split, and reopen events are available?
- **OQ-08:** Are stable order, line, modifier, table, employee, event-version, and visit identifiers available?
- **OQ-09:** What POS rate limits, expected latency, event-ordering guarantees, history access, and retry rules apply?
- **OQ-10:** Can the POS or receipt supply a visit-specific token for stronger review matching?

### Worker workflow

- **OQ-15:** What acceptance and completion thresholds define an overdue ticket by station or item type?
- **OQ-16:** Which exception reason codes add useful context without slowing workers?
- **OQ-18:** Are offline worker actions prohibited in Version 1, or must any actions be queued locally?

### Identity and access

- **OQ-20:** Which roles may view employee-level analytics, review text, exports, and audit details?
- **OQ-21:** Is multi-factor authentication required for all administrators or only specified high-risk actions?
- **OQ-22:** What session duration and idle timeout apply to management and worker sessions?

### Reviews and reports

- **OQ-23:** Which review questions, category scores, tags, languages, and moderation rules are required?
- **OQ-24:** What table/time matching window and confidence threshold are acceptable?
- **OQ-25:** Which report formats, schedules, recipients, comparison periods, and delivery provider are required?
- **OQ-26:** Which export formats and maximum export sizes are permitted?

### Operations, privacy, and compliance

- **OQ-27:** What production uptime target is required?
- **OQ-28:** What recovery-time objective and recovery-point objective are required?
- **OQ-29:** How frequently must recurring backup-restore tests run?
- **OQ-30:** What is the exact manual service process during a Bar-System outage?
- **OQ-31:** How long must source events, workflow events, employee analytics, reviews, exports, reports, application logs, and backups be retained?
- **OQ-32:** Which labor-monitoring, privacy, data-residency, and guest-consent rules apply in the operating jurisdiction?
- **OQ-33:** Which exact tablet models, browsers, orientation, network, and mounting position will the pilot use?
