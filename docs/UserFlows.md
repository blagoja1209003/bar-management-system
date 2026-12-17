# User Flows

## Scope and assumptions

- The frontend is one React single-page application with public, worker, and management layouts.
- The SPA uses versioned REST APIs for commands and authoritative request/response data, Server-Sent Events (SSE) for live server-to-client queue updates, and a backend that persists operational state in PostgreSQL.
- Administrators and analysts share management analytics pages. Permissions control available navigation and actions.
- The current Version 1 frontend includes management/analyst analytics and two permission-controlled manager recovery actions on the ticket timeline: reassign and reopen. The broader administrator configuration, device, integration, audit, and report-management screens are later frontend work; required pilot setup must use an authorized, documented operational process until then.
- Workers are bartenders or baristas with one open bar-level work session and, while covering a station, one active default tablet/station assignment.
- A tablet must be registered, but its station type is selected after a worker enters a valid username and PIN or password. Every active worker may select any active station in Version 1.
- The **tablet default worker** is the employee whose login created the tablet's active station assignment and is suggested for new actions on that tablet.
- The **acting worker** may differ from the tablet default only for a permitted one-action Version 1 quick switch before accepting a new sub-ticket.
- Version 1 quick switch does not ask the selected worker to re-enter their PIN or password, applies to one acceptance, does not change coverage, and does not count as working two stations simultaneously.
- Acceptance creates exclusive responsibility for the whole station sub-ticket. The responsible employee must normally finish it; another employee requires administrator-controlled reassignment.
- Accepted work remains visible on the same W02 queue page and displays **Finish as [current responsible employee]** on its accepted-work card. There is no W03 details page, employee picker, second quick switch, or worker Undo at Finish, and the backend requires the named employee to have an open WorkSession and remain responsible.
- Pressing the named Finish control is deliberate Version 1 identity confirmation, not physical proof of who touched the shared tablet; the completion event records that identity method.
- For unaccepted work, the station queue displays the complete preparation details of the next eligible sub-ticket. Workers do not select or open an arbitrary new sub-ticket before accepting it.
- Version 1 orders each station queue by `station_available_at` from oldest to newest, with the sub-ticket identifier as a stable tie-breaker.
- Acceptance is one queue-level action: **Accept next as [employee]**. The backend atomically confirms that the displayed sub-ticket is still first in the queue. If the queue changed, nothing is accepted; the preview refreshes and the worker taps again.
- Several tablets may cover the same station and each may have a different tablet default worker. There is no single global station default.
- Servers continue using the POS and do not start, accept, or finish work in Bar-System.
- There is no public sign-up. Administrators create employee access and invite management users.
- Each bar uses its own PostgreSQL database and one establishment record. The same schema, migrations, and application code are reusable for later bars without an organization hierarchy in Version 1.
- The simulated order source is a development/testing capability, not a normal production-user page.

## Flow 1: Sign in to management

- **User:** Administrator or analyst
- **Goal:** Enter the permitted management area
- **Start:** Sign-in page opens
- **Success:** Role-appropriate management overview is visible

### Happy path

1. User enters email and password.
2. User submits the form.
3. System validates the credentials and account status.
4. System creates an authenticated session.
5. System opens the management overview with permitted navigation.

### Alternative and error paths

- Invalid credentials -> Explain that sign-in failed without revealing which field was wrong -> Preserve email -> Allow retry.
- Inactive account -> Explain that access is unavailable -> Offer sign out or contact administrator.
- Service unavailable -> Preserve non-sensitive input -> Offer retry.
- Already signed in -> Open the role-appropriate start page.
- User cancels -> Leave the application without creating a session.

### Flowchart

```mermaid
flowchart TD
    A["Start: Sign-in page"] --> B["Enter email and password"]
    B --> C["Submit"]
    C --> D{"Credentials valid?"}
    D -->|"No"| E["Explain failure and preserve email"]
    E --> B
    D -->|"Yes"| F{"Account active and authorized?"}
    F -->|"No"| G["Access denied: sign out or contact administrator"]
    F -->|"Yes"| H{"Service available?"}
    H -->|"No"| I["Preserve safe input and offer Retry"]
    I --> C
    H -->|"Yes"| J["Success: Management overview"]
```

## Flow 2: Activate an invited management account

- **User:** Invited administrator or analyst
- **Goal:** Activate an account and set credentials
- **Start:** User opens a valid invitation link
- **Success:** Account is active and management overview is visible

### Happy path

1. System validates the invitation.
2. User reviews the account identity and role.
3. User enters and confirms a valid password.
4. User accepts required policies.
5. User submits the form.
6. System activates the account and opens the management overview.

### Alternative and error paths

- Invitation invalid or expired -> Explain the problem -> Offer request for a replacement invitation.
- Password invalid -> Explain the password requirements -> Return to the form with safe fields preserved.
- Invitation already used -> Offer sign-in or access recovery.
- User does not accept required policy -> Explain why activation cannot continue -> Allow review or clear exit.
- Service unavailable -> Preserve safe input for the current session -> Allow retry.

### Flowchart

```mermaid
flowchart TD
    A["Start: Invitation link opens"] --> B{"Invitation valid?"}
    B -->|"No"| C["Explain invalid or expired invitation"]
    C --> D["Request replacement or exit safely"]
    B -->|"Yes"| E["Review identity and role"]
    E --> F["Enter password and accept required policies"]
    F --> G{"Input valid?"}
    G -->|"No"| H["Explain issue and preserve safe input"]
    H --> F
    G -->|"Yes"| I{"Activation available?"}
    I -->|"No"| J["Preserve safe input and offer Retry"]
    J --> I
    I -->|"Yes"| K["Activate account"]
    K --> L["Success: Management overview"]
```

## Flow 3: Recover management access

- **User:** Administrator or analyst
- **Goal:** Set a new password
- **Start:** Recover-access page opens
- **Success:** Password is changed and sign-in is available

### Happy path

1. User enters their email.
2. User requests a recovery link.
3. System shows the same safe confirmation whether or not the email exists.
4. User opens the recovery link.
5. User enters and confirms a valid new password.
6. System saves the password and returns to sign-in.

### Alternative and error paths

- Email invalid -> Explain the format problem -> Return to the form.
- Link expired or already used -> Explain the problem -> Offer a new recovery request.
- New password invalid -> Explain requirements -> Preserve the valid token -> Return to the password form.
- Service unavailable -> Keep safe input -> Allow retry.
- User remembers password -> Return to sign-in.

### Flowchart

```mermaid
flowchart TD
    A["Start: Recover-access page"] --> B["Enter email"]
    B --> C{"Email format valid?"}
    C -->|"No"| D["Explain format problem"]
    D --> B
    C -->|"Yes"| E["Request recovery link"]
    E --> F["Show safe confirmation"]
    F --> G["Open recovery link"]
    G --> H{"Link valid?"}
    H -->|"No"| I["Explain expiration or prior use"]
    I --> J["Request a new link or return to sign-in"]
    H -->|"Yes"| K["Enter and confirm new password"]
    K --> L{"Password valid and service available?"}
    L -->|"No"| M["Explain problem, preserve valid token, and retry"]
    M --> K
    L -->|"Yes"| N["Save password"]
    N --> O["Success: Sign-in available"]
```

## Flow 4: Review personal account security

- **User:** Administrator or analyst
- **Goal:** Update personal account security
- **Start:** My account page opens
- **Success:** Requested security change is saved

### Happy path

1. User reviews their account identity and active security options.
2. User chooses a permitted change.
3. User confirms their current credentials when required.
4. User enters valid new information.
5. User confirms the change.
6. System saves the change and displays confirmation.

### Alternative and error paths

- Current credential invalid -> Explain failure -> Allow retry or recovery.
- New information invalid -> Explain the affected field -> Preserve safe input.
- Session expired -> Send user to sign-in -> Return to My account after successful sign-in.
- User cancels -> Return to My account without changes.
- Service unavailable -> Preserve safe input -> Allow retry.

### Flowchart

```mermaid
flowchart TD
    A["Start: My account page"] --> B["Choose a security change"]
    B --> C["Confirm current credentials when required"]
    C --> D{"Credentials valid?"}
    D -->|"No"| E["Explain failure and offer Retry or Recovery"]
    E --> C
    D -->|"Yes"| F["Enter new information"]
    F --> G{"New information valid?"}
    G -->|"No"| H["Explain affected field and preserve safe input"]
    H --> F
    G -->|"Yes"| I{"Confirm change?"}
    I -->|"No"| J["Clear exit: Return without changes"]
    I -->|"Yes"| K{"Save successful?"}
    K -->|"No"| L["Preserve safe input and offer Retry"]
    L --> K
    K -->|"Yes"| M["Success: Security change confirmed"]
```

## Flow 5: Log in, select a station, and establish tablet coverage

- **User:** Worker
- **Goal:** Join the on-shift roster and create one active station assignment for the tablet
- **Start:** Registered tablet opens the worker area
- **Success:** Live queue displays the selected station and logged-in tablet default worker

### Happy path

1. System confirms that the tablet is registered and active.
2. Employee enters their unique username and PIN or password.
3. System validates the credential and loads all active stations; every active worker may work at any active station in Version 1.
4. Employee selects one station type.
5. System verifies that the employee is not already the default on another active tablet/station assignment.
6. System creates or resumes the employee's one bar-level work session.
7. System creates the tablet/station assignment and makes the logged-in employee this tablet's default worker.
8. System opens the authoritative queue for the selected station.

### Alternative and error paths

- Tablet not registered -> Explain that an administrator must register it -> Allow retry after registration.
- Login invalid or employee inactive -> Explain the problem -> Allow retry or manager assistance.
- No active station -> Create no tablet coverage -> Offer retry or manager assistance.
- Employee is already the default on another active tablet assignment -> Explain the conflict -> Require ending the previous assignment or cancel.
- Station becomes inactive before confirmation -> Refresh the active station list -> Allow another selection.
- Work-session or assignment service unavailable -> Preserve safe selection -> Show reconnecting and allow retry.
- Queue unavailable -> Show reconnecting state -> Offer retry or documented manual fallback.
- Worker cancels -> Return to the login screen without creating a work session or tablet assignment.

### Flowchart

```mermaid
flowchart TD
    A["Start: Worker area opens"] --> B{"Tablet registered and active?"}
    B -->|"No"| C["Explain that an administrator must register it"]
    C --> D["Retry after registration or exit safely"]
    B -->|"Yes"| E["Enter username and PIN or password"]
    E --> F{"Credentials valid and account active?"}
    F -->|"No"| G["Explain problem<br/>Retry or request manager help"]
    G --> E
    F -->|"Yes"| H["Load all active stations"]
    H --> I{"Active station available?"}
    I -->|"No"| J["Create no coverage<br/>Retry or exit safely"]
    I -->|"Yes"| K["Employee selects station type"]
    K --> L{"Already default on another active tablet?"}
    L -->|"Yes"| M["End previous assignment or cancel"]
    M --> K
    L -->|"No"| N["Create or resume bar-level work session"]
    N --> O["Create tablet/station assignment<br/>Logged-in employee becomes tablet default"]
    O --> P{"Queue available?"}
    P -->|"No"| Q["Show reconnecting state and manual fallback"]
    Q --> P
    P -->|"Yes"| R["Success: Selected station queue and tablet default visible"]
```

## Flow 6: Accept and finish the next station sub-ticket

- **User:** Worker
- **Goal:** Accept exclusive responsibility for and complete the next eligible station sub-ticket
- **Start:** The live station queue displays a full preview of its next eligible new sub-ticket
- **Success:** Completion is recorded by the responsible employee and the sub-ticket leaves the active queue

### Happy path

1. System displays the items, quantities, modifiers, and notes for the next eligible new sub-ticket directly in the station queue.
2. The action reads **Accept next as Peter**, using this tablet's default worker.
3. If Peter is accepting, he taps the action once. Otherwise an on-shift employee with another active tablet assignment is selected through the no-extra-credential Version 1 quick switch and the action changes to **Accept next as [selected worker]**.
4. The request identifies the displayed next sub-ticket and its version.
5. System validates the actor, work session, tablet assignment, and identity method, then atomically confirms that the displayed sub-ticket is still first in the station queue.
6. System accepts that sub-ticket, records the accepting employee as the exclusive current responsible employee, and clears any quick-switch selection.
7. On the same W02 page, system removes the sub-ticket from the new-work preview and displays it as accepted work.
8. The responsible employee prepares all items in the sub-ticket.
9. The accepted-work card on W02 displays **Finish as [current responsible employee]** and offers no employee picker, second quick switch, or worker Undo.
10. The responsible employee presses the named Finish control.
11. System verifies that the named employee still has an open WorkSession and remains the current responsible employee, records the Version 1 identity method and completion once, and opens the updated queue.

### Alternative and error paths

- No eligible new sub-ticket exists -> Show an empty next-work state and disable acceptance -> Keep live updates active.
- Displayed next sub-ticket was claimed, changed, rerouted, or cancelled before acceptance -> Accept nothing -> Refresh the next-work preview -> Require a new deliberate tap.
- Acceptance outcome is unknown because the connection dropped -> Show a pending state -> Reconcile with the server before allowing retry -> Never create duplicate acceptance.
- Tablet default is not accepting -> Open the eligible on-shift worker picker -> Select a worker with another active tablet assignment -> Continue without changing coverage.
- Selected worker is off shift, inactive, or no longer assigned elsewhere -> Prevent acceptance -> Explain why -> Allow another worker or manager assistance.
- Version 1 one-action identity selection expires -> Clear the selection -> Restore the tablet default -> Allow the action to be started again.
- Completion fails -> Keep the sub-ticket accepted and visible -> Reconcile and offer safe retry.
- Non-responsible worker attempts Finish -> Do not offer an employee picker -> Reject the action -> Show the named responsible employee -> Offer administrator reassignment when exceptional recovery is needed.
- Finish pressed accidentally -> Do not offer worker Undo -> Keep the completion in history -> Require a permitted manager to reopen it with a reason from the ticket timeline.
- Responsible employee cannot finish -> Keep original acceptance -> Require administrator reassignment with a reason before another worker may finish.
- Responsible employee's session is closed or expires -> Preserve server-side responsibility and keep the ticket accepted -> Require that employee to restore their session or an administrator to reassign.

### Flowchart

```mermaid
flowchart TD
    A["Start: Queue shows full preview of next eligible sub-ticket"] --> B{"Eligible sub-ticket exists?"}
    B -->|"No"| C["Show empty state and keep live updates active"]
    C --> A
    B -->|"Yes"| D{"Tablet default worker is acting?"}
    D -->|"No"| E["Select on-shift worker<br/>Do not re-enter PIN or password"]
    D -->|"Yes"| F["Tap Accept next as default worker"]
    E --> G["Tap Accept next as selected worker"]
    F --> H["Validate actor and atomically verify displayed next sub-ticket"]
    G --> H
    H --> I{"Still first and eligible?"}
    I -->|"No"| J["Accept nothing and refresh next preview"]
    J --> A
    I -->|"Unknown"| K["Show pending and reconcile without duplicating"]
    K --> H
    I -->|"Yes"| L["Record exclusive responsible employee<br/>Clear temporary actor"]
    L --> M["Remain on W02<br/>Show accepted work and prepare items"]
    M --> N["Show Finish on accepted W02 card<br/>No employee picker"]
    N --> O["Responsible employee submits named Finish"]
    O --> P{"Named employee has open WorkSession<br/>and remains responsible?"}
    P -->|"No"| Q["Keep ticket accepted<br/>Restore session or use administrator reassignment"]
    Q --> N
    P -->|"Yes"| R{"Completion confirmed?"}
    R -->|"No"| S["Keep sub-ticket accepted<br/>Reconcile and offer safe Retry"]
    S --> N
    R -->|"Yes"| T["Record completion"]
    T --> U["Success: Updated queue<br/>Manager reopen remains available from the timeline"]
```

## Flow 7: Respond to a changed ticket

- **User:** Worker
- **Goal:** Understand and safely handle an order changed after display or acceptance
- **Start:** Worker sees a changed-ticket alert
- **Success:** Worker acknowledges the current instructions or safely exits cancelled work

### Happy path

1. Worker selects the changed accepted-work card already visible on W02.
2. System highlights added, removed, or modified lines.
3. Worker reviews the current instructions.
4. Worker acknowledges the change.
5. System records acknowledgement.
6. Worker continues preparation using the current ticket.

### Alternative and error paths

- Entire ticket cancelled -> Explain cancellation -> Record acknowledgement -> Return to queue.
- Removed item may already be prepared -> Offer manager-defined waste/exception action -> Preserve audit history.
- Change is unclear -> Offer manager assistance -> Keep ticket visibly blocked or accepted according to policy.
- Acknowledgement fails -> Keep the change highlighted -> Allow retry.
- Another update arrives -> Replace comparison with the newest authoritative version -> Require acknowledgement again.

### Flowchart

```mermaid
flowchart TD
    A["Start: Changed-ticket alert on W02"] --> B["Expand or focus the changed card on W02"]
    B --> C["Highlight added, removed, and modified lines"]
    C --> D{"Entire ticket cancelled?"}
    D -->|"Yes"| E["Explain cancellation and record acknowledgement"]
    E --> F["Clear exit: Return to queue"]
    D -->|"No"| G{"Instructions clear?"}
    G -->|"No"| H["Request manager help and keep status visible"]
    H --> B
    G -->|"Yes"| I["Acknowledge newest version"]
    I --> J{"Acknowledgement saved?"}
    J -->|"No"| K["Keep changes highlighted and offer Retry"]
    K --> I
    J -->|"Yes"| L["Success: Continue preparation with current instructions"]
```

## Flow 8: Recover worker queue after connection loss

- **User:** Worker
- **Goal:** Return to an authoritative live queue
- **Start:** Worker queue reports offline, stale, or reconnecting status
- **Success:** Queue is synchronized and safe actions are available

### Happy path

1. System clearly marks the queue as disconnected or stale.
2. System attempts to reconnect.
3. System requests missed changes or a complete current queue.
4. System restores the tablet's active station assignment, tablet default worker, eligible on-shift roster, and sub-ticket state from the authoritative service.
5. System clears any unfinished one-action identity selection so the next acting worker must confirm again.
6. System reconciles displayed tickets and highlights important changes received during the interruption.
7. Worker acknowledges changes and continues.

### Alternative and error paths

- Reconnection fails -> Continue showing offline warning -> Offer retry and documented manual fallback.
- Worker action was pending -> Show pending status -> Confirm server result before allowing another submission.
- Ticket changed during outage -> Highlight the authoritative current version -> Require acknowledgement.
- Tablet assignment, tablet default, or on-shift roster changed during outage -> Show the new coverage state -> Require a fresh login or Version 1 one-action selection before an action.
- Previously selected quick-switch worker cannot be safely restored -> Clear the temporary selection -> Return the proposed actor to the tablet default.
- Worker chooses to leave -> End local worker session safely without changing ticket ownership unexpectedly.

### Flowchart

```mermaid
flowchart TD
    A["Start: Queue becomes offline or stale"] --> B["Mark data as stale and attempt reconnect"]
    B --> C{"Connection restored?"}
    C -->|"No"| D["Offer Retry and documented manual fallback"]
    D --> E{"Worker leaves?"}
    E -->|"Yes"| F["Clear exit: End local session safely"]
    E -->|"No"| B
    C -->|"Yes"| G["Restore tablet/station assignment,<br/>tablet default, roster, and authoritative sub-tickets"]
    G --> H{"Pending action exists?"}
    H -->|"Yes"| I["Confirm server result before another action"]
    H -->|"No"| J["Reconcile displayed tickets"]
    I --> J
    J --> K["Clear unfinished quick-switch identity"]
    K --> L{"Coverage or important ticket changes received?"}
    L -->|"Yes"| M["Highlight changes and require acknowledgement"]
    M --> N["Success: Synchronized queue with fresh action identity"]
    L -->|"No"| N
```

## Flow 9: Monitor live service

- **User:** Administrator or analyst with live-view permission
- **Goal:** Read current queue health and identify overdue or blocked work without changing operational state
- **Start:** Read-only management overview opens
- **Success:** User understands the current issue and opens its timeline or exits without modifying service state

### Happy path

1. User reviews station queue totals, oldest ticket age, overdue count, active tablet coverage, and data freshness.
2. User applies a station, status, or overdue filter.
3. User selects an affected order or sub-ticket.
4. System opens the order/sub-ticket timeline in the user's permitted mode.
5. User reviews routing, acceptance, completion, changes, and exceptions.
6. User returns to the overview or, if they are a permitted manager, deliberately starts the separate reassignment or reopen flow from the timeline.

### Alternative and error paths

- No matching tickets -> Explain that the filtered result is empty -> Offer clear or edit filters.
- Station uncovered -> Show that no active tablet assignment covers it -> Direct staff to complete a validated worker login or leave the station visibly uncovered.
- Tablet default temporarily away -> Show current coverage and recent quick-switch activity without changing the work session.
- Accepted sub-ticket needs another employee -> Keep the overview read-only -> Let a permitted manager open the timeline and deliberately start Flow 31.
- Completed sub-ticket was finished accidentally -> Keep the overview read-only -> Let a permitted manager open the timeline and deliberately start Flow 34.
- Sub-ticket no longer active -> Show current status -> Offer return to the overview.
- User lacks timeline permission -> Explain the restriction -> Keep permitted summary information visible.
- Data is stale -> Warn the user -> Refresh authoritative data before opening details.

### Flowchart

```mermaid
flowchart TD
    A["Start: Read-only management overview"] --> B["Review queue totals, oldest age,<br/>overdue work, coverage, and freshness"]
    B --> C["Apply station, status, or overdue filter"]
    C --> D{"Matching order or sub-ticket found?"}
    D -->|"No"| E["Explain empty result and offer Clear filters"]
    E --> C
    D -->|"Yes"| F["Open permitted order/sub-ticket timeline"]
    F --> G{"Data current?"}
    G -->|"Yes"| H["Success: Understand issue<br/>Return or start a separate permitted recovery flow"]
    G -->|"No"| I["Refresh authoritative state"]
    I --> F
```

## Flow 10: Investigate an order or ticket

- **User:** Administrator
- **Goal:** Reconstruct what happened to a specific order
- **Start:** Order search page opens
- **Success:** Complete available timeline is visible with data-quality limitations identified

### Happy path

1. Administrator searches by order, table, employee, item, or time.
2. System returns matching orders and tickets.
3. Administrator selects one result.
4. System opens the order/ticket timeline.
5. Administrator reviews source receipt, routing, worker actions, changes, and completion.
6. Administrator returns to search with filters retained.

### Alternative and error paths

- Search input invalid -> Explain expected format -> Preserve usable filters.
- No results -> Explain the result -> Offer broader dates or cleared filters.
- Order deleted or unavailable -> Explain that it cannot be opened -> Return to results.
- Partial source data -> Display a data-quality warning and known missing period.
- Network failure -> Preserve search and selected identifier -> Allow retry.
- Unauthorized employee details -> Hide restricted details while retaining allowed operational events.

### Flowchart

```mermaid
flowchart TD
    A["Start: Order search page"] --> B["Enter order, table, employee, item, or time filters"]
    B --> C{"Search input valid?"}
    C -->|"No"| D["Explain expected format and preserve usable filters"]
    D --> B
    C -->|"Yes"| E{"Results found?"}
    E -->|"No"| F["Explain no results and offer broader filters"]
    F --> B
    E -->|"Yes"| G["Select an order or ticket"]
    G --> H{"Record available and permitted?"}
    H -->|"No"| I["Explain unavailable or restricted details"]
    I --> E
    H -->|"Yes"| J["Review source, routing, worker, change, and completion timeline"]
    J --> K{"Data incomplete?"}
    K -->|"Yes"| L["Show known missing period and quality warning"]
    L --> M["Success: Return to results with filters retained"]
    K -->|"No"| M
```

## Flow 11: Create an employee — Phase 2 administrator panel

- **User:** Administrator
- **Goal:** Give a worker or management user appropriate access
- **Start:** Employees and access page opens
- **Success:** Employee account is saved with the intended role and status

### Happy path

1. Administrator chooses Create employee.
2. Administrator enters identity and employment details.
3. Administrator selects one or more roles and permitted establishment scope.
4. Administrator creates a unique username and configures whether the worker logs in with a PIN or password; only a secure hash is stored.
5. For a management role, administrator enters a unique email and sends an account-activation invitation so the user sets a strong management password.
6. Administrator reviews and submits.
7. System saves the employee and records an audit event.
8. System shows employee details, username, credential status, roles, and activation status. All active workers can work every active station in Version 1.

### Alternative and error paths

- Required details missing -> Explain affected fields -> Preserve input.
- Email already exists -> Open the existing account instead of duplicating it.
- External POS employee identity already exists -> Link its separate external reference when appropriate; do not turn it into an account automatically.
- Administrator tries to grant a higher permission than allowed -> Explain restriction -> Return to permitted roles.
- Username already exists -> Explain the conflict -> Require another establishment-unique username.
- PIN or password does not meet the configured policy -> Explain the requirements -> Preserve other safe fields.
- Management invitation delivery fails -> Save management access as pending -> Offer resend or recovery; keep worker-only access independent.
- Administrator cancels -> Confirm discard when there are unsaved changes -> Return to list.
- Save fails -> Preserve input -> Allow retry.

### Flowchart

```mermaid
flowchart TD
    A["Start: Employees and access page"] --> B["Choose Create employee"]
    B --> C["Enter identity and employment details"]
    C --> D["Select roles, unique username, PIN/password login type,<br/>and management email when applicable"]
    D --> E{"Details valid and permitted?"}
    E -->|"No"| F["Explain affected fields or permission limit"]
    F --> C
    E -->|"Duplicate identity"| G["Open or link existing employee"]
    G --> H["Clear exit: Existing employee details"]
    E -->|"Yes"| I{"Submit?"}
    I -->|"No"| J["Confirm discard or continue editing"]
    J --> C
    I -->|"Yes"| K{"Save successful?"}
    K -->|"No"| L["Preserve input and offer Retry"]
    L --> I
    K -->|"Yes"| M["Save account, roles, credential hashes, and audit event"]
    M --> N{"Management invitation required and delivered?"}
    N -->|"No"| O["Keep pending and offer Resend"]
    N -->|"Not required or Yes"| P["Success: Employee details, username, roles, and activation status"]
    O --> P
```

## Flow 12: Change or revoke employee access — Phase 2 administrator panel

- **User:** Administrator
- **Goal:** Change a user's role, status, or permitted scope
- **Start:** Employee details page opens
- **Success:** New access state is active and recorded

### Happy path

1. Administrator reviews the employee's current access.
2. Administrator chooses Edit access.
3. Administrator changes the allowed role, status, username, credential type, or management email.
4. System shows the effect of the change.
5. Administrator confirms.
6. System saves the change, removes the worker from affected active rosters, invalidates affected quick-switch confirmations, revokes sessions when required, and records an audit event.

### Alternative and error paths

- Employee not found -> Explain that the record is unavailable -> Return to employee list.
- Change would remove the last required administrator -> Block the action -> Explain how to recover.
- Administrator lacks permission -> Explain restriction -> Return to read-only details.
- Worker is the default on an active tablet/station assignment -> End that assignment or block the access change until its effect is confirmed; do not silently change another tablet.
- Worker has accepted active sub-tickets -> Preserve the history and current responsibility -> Require explicit administrator reassignment before another employee may finish.
- Administrator cancels -> Keep existing access unchanged.
- Save fails -> Preserve proposed change -> Offer retry.

### Flowchart

```mermaid
flowchart TD
    A["Start: Employee details"] --> B{"Employee found?"}
    B -->|"No"| C["Explain unavailability and return to employee list"]
    B -->|"Yes"| D["Choose Edit access"]
    D --> E["Change role, status, username, credential type,<br/>or management email"]
    E --> F{"Change permitted and safe?"}
    F -->|"No permission"| G["Explain restriction and return to read-only details"]
    F -->|"Would remove last administrator"| H["Block change and explain recovery"]
    H --> E
    F -->|"Yes"| I{"Worker covers a station or active ticket?"}
    I -->|"Yes"| J["Show affected coverage and require replacement or explicit safe handling"]
    I -->|"No"| K["Review effect and confirm"]
    J --> K
    K --> L{"Save?"}
    L -->|"No"| M["Clear exit: Keep existing access"]
    L -->|"Yes"| N{"Save successful?"}
    N -->|"No"| O["Preserve proposed change and offer Retry"]
    O --> L
    N -->|"Yes"| P["Update rosters, invalidate affected confirmations,<br/>revoke sessions if needed, and audit"]
    P --> Q["Success: Updated access and coverage state"]
```

## Flow 13: Configure a station — Phase 2 administrator panel

- **User:** Administrator
- **Goal:** Create or update a preparation station
- **Start:** Stations configuration opens
- **Success:** Valid station configuration is active

### Happy path

1. Administrator chooses Create station or selects an existing station.
2. Administrator enters the station name, active status, and display settings.
3. Administrator reviews affected routing and devices.
4. Administrator submits the change.
5. System validates and saves it.
6. System displays the updated station and audit confirmation.

### Alternative and error paths

- Name missing or duplicated -> Explain problem -> Preserve input.
- Disabling station would leave active routes without a destination -> Explain affected rules -> Require rerouting or cancellation.
- Station has connected devices -> Explain the effect before disabling.
- Administrator cancels -> Return without changes.
- Save fails -> Preserve input -> Offer retry.

### Flowchart

```mermaid
flowchart TD
    A["Start: Stations configuration"] --> B{"Create or edit?"}
    B -->|"Create"| C["Enter station name, status, and display settings"]
    B -->|"Edit"| D["Select station and change settings"]
    C --> E["Review affected routes and devices"]
    D --> E
    E --> F{"Configuration valid?"}
    F -->|"Duplicate or missing name"| G["Explain problem and preserve input"]
    G --> C
    F -->|"Would break routes"| H["Require rerouting or keep station active"]
    H --> E
    F -->|"Yes"| I{"Confirm save?"}
    I -->|"No"| J["Clear exit: Return without changes"]
    I -->|"Yes"| K{"Save successful?"}
    K -->|"No"| L["Preserve input and offer Retry"]
    L --> I
    K -->|"Yes"| M["Success: Updated station and audit confirmation"]
```

## Flow 14: Configure a routing rule — Phase 2 administrator panel

- **User:** Administrator
- **Goal:** Send an item or category to the correct station
- **Start:** Routing rules page opens
- **Success:** A validated routing rule is active

### Happy path

1. Administrator chooses Create rule or selects an existing rule.
2. Administrator selects the item/category and destination station.
3. Administrator defines priority or other permitted conditions.
4. System previews affected menu items.
5. Administrator confirms the rule.
6. System validates conflicts, saves the rule, and records an audit event.

### Alternative and error paths

- Item mapping missing -> Link to menu mappings -> Return to the unfinished rule afterward.
- Destination station inactive -> Explain problem -> Offer active stations.
- Rule conflicts or leaves ambiguous routing -> Explain affected items -> Require correction.
- Administrator cancels -> Offer discard or continue editing.
- Save fails -> Preserve the unsaved rule -> Allow retry.

### Flowchart

```mermaid
flowchart TD
    A["Start: Routing rules page"] --> B["Create or edit a rule"]
    B --> C["Select item or category and destination station"]
    C --> D{"Required mapping and station available?"}
    D -->|"No mapping"| E["Open menu mappings"]
    E --> C
    D -->|"Inactive station"| F["Explain problem and offer active stations"]
    F --> C
    D -->|"Yes"| G["Preview affected items"]
    G --> H{"Rule conflict-free?"}
    H -->|"No"| I["Explain ambiguity and require correction"]
    I --> C
    H -->|"Yes"| J{"Confirm save?"}
    J -->|"No"| K["Discard or continue editing"]
    K --> C
    J -->|"Yes"| L{"Save successful?"}
    L -->|"No"| M["Preserve rule and offer Retry"]
    M --> J
    L -->|"Yes"| N["Success: Active rule and audit event"]
```

## Flow 15: Map a POS item — Phase 2 administrator panel

- **User:** Administrator
- **Goal:** Connect an external POS item to an internal item and route
- **Start:** Menu/POS mappings page opens
- **Success:** External item is mapped and will produce correctly routed work

### Happy path

1. Administrator filters to unmapped or changed source items.
2. Administrator selects a source item.
3. Administrator chooses or creates the internal item/category.
4. Administrator reviews the resulting station route.
5. Administrator saves the mapping.
6. System validates uniqueness and shows the item as mapped.

### Alternative and error paths

- Source item no longer exists -> Mark it unavailable -> Return to mappings.
- Internal item or route missing -> Offer the relevant configuration path -> Return with selection preserved.
- Mapping conflicts with another source item -> Explain whether linking is allowed -> Require an explicit choice.
- Source data unavailable -> Show last synchronization and offer retry.
- Save fails -> Preserve the proposed mapping -> Allow retry.

### Flowchart

```mermaid
flowchart TD
    A["Start: Menu and POS mappings"] --> B["Filter and select a source item"]
    B --> C{"Source item available?"}
    C -->|"No"| D["Mark unavailable and return to mappings"]
    C -->|"Yes"| E["Choose or create internal item and category"]
    E --> F{"Internal item and route complete?"}
    F -->|"No"| G["Open required configuration and preserve selection"]
    G --> E
    F -->|"Yes"| H["Review resulting station route"]
    H --> I{"Mapping unique or explicitly shared?"}
    I -->|"No"| J["Explain conflict and require explicit choice"]
    J --> E
    I -->|"Yes"| K{"Save successful?"}
    K -->|"No"| L["Preserve mapping and offer Retry"]
    L --> K
    K -->|"Yes"| M["Success: Item shown as mapped"]
```

## Flow 16: Register a worker tablet — Phase 2 administrator panel

- **User:** Administrator
- **Goal:** Authorize one tablet for worker mode without permanently fixing its station or employee
- **Start:** Registered tablets page opens
- **Success:** Tablet is active and ready for a worker to authenticate and select any active station

### Happy path

1. Administrator chooses Register tablet.
2. Administrator enters a device label and establishment.
3. System creates a short-lived one-time registration code.
4. Administrator or installer enters the code on the tablet.
5. System validates the code and device.
6. Administrator confirms the device.
7. System displays the tablet as active with no permanent station or employee binding.

### Alternative and error paths

- Establishment unavailable -> Explain problem -> Offer an allowed establishment or cancel.
- Registration code expires -> Explain expiration -> Generate a replacement.
- Code already used -> Reject reuse -> Generate a replacement or cancel.
- Wrong tablet appears -> Cancel confirmation -> Revoke pending registration.
- Device later lost -> Revoke it from the device list -> End its sessions.
- Administrator attempts to bind a permanent station or employee -> Explain that worker login creates the temporary tablet/station assignment and tablet default.
- Service unavailable -> Preserve pending registration where safe -> Allow retry.

### Flowchart

```mermaid
flowchart TD
    A["Start: Registered tablets page"] --> B["Choose Register tablet"]
    B --> C["Enter device label and establishment"]
    C --> D{"Establishment and details valid?"}
    D -->|"No"| E["Explain problem and preserve input"]
    E --> C
    D -->|"Yes"| F["Generate short-lived one-time code"]
    F --> G["Enter code on worker tablet"]
    G --> H{"Code valid, unused, and unexpired?"}
    H -->|"No"| I["Explain problem and generate replacement or cancel"]
    I --> F
    H -->|"Yes"| J["Confirm displayed tablet and station"]
    J --> K{"Correct registered tablet?"}
    K -->|"No"| L["Revoke pending registration"]
    L --> A
    K -->|"Yes"| M["Success: Tablet registered<br/>Station and default chosen at worker login"]
```

## Flow 17: Manage table QR codes — Phase 2 administrator panel

- **User:** Administrator
- **Goal:** Create or replace a review QR code for a table
- **Start:** Tables and QR codes page opens
- **Success:** Correct table has an active QR code ready for use

### Happy path

1. Administrator creates or selects a table.
2. Administrator chooses Generate or Replace QR code.
3. System explains whether an old code will remain valid.
4. Administrator confirms.
5. System generates a random table token and preview.
6. Administrator downloads or prints the code.
7. System shows the active code status.

### Alternative and error paths

- Table name duplicated -> Explain problem -> Preserve input.
- Replacing a code would invalidate printed copies -> Warn before confirmation.
- Generation fails -> Keep existing code active -> Offer retry.
- Download fails -> Keep code available -> Offer another download.
- Administrator cancels -> Preserve current active code.

### Flowchart

```mermaid
flowchart TD
    A["Start: Tables and QR codes page"] --> B["Create or select a table"]
    B --> C{"Table details valid?"}
    C -->|"No"| D["Explain duplicate or missing details"]
    D --> B
    C -->|"Yes"| E["Choose Generate or Replace QR code"]
    E --> F{"Replacement invalidates printed copies?"}
    F -->|"Yes"| G["Warn administrator and request confirmation"]
    G --> H{"Continue?"}
    H -->|"No"| I["Clear exit: Preserve current code"]
    H -->|"Yes"| J["Generate random table token"]
    F -->|"No"| J
    J --> K{"Generation successful?"}
    K -->|"No"| L["Keep current code active and offer Retry"]
    L --> E
    K -->|"Yes"| M["Preview and download or print code"]
    M --> N["Success: Active QR status visible"]
```

## Flow 18: Create a scheduled report — Phase 2 administrator panel

- **User:** Administrator
- **Goal:** Deliver a recurring operational report
- **Start:** Scheduled reports page opens
- **Success:** Valid report schedule is active

### Happy path

1. Administrator chooses Create report.
2. Administrator selects metrics, filters, comparison period, and format.
3. Administrator enters approved recipients.
4. Administrator selects frequency, local delivery time, and time zone.
5. System previews the scope and next delivery.
6. Administrator activates the schedule.
7. System saves it and shows the next run.

### Alternative and error paths

- Required definition missing -> Explain affected fields -> Preserve input.
- Recipient invalid or unauthorized -> Explain problem -> Require correction.
- Time or time zone invalid -> Explain the expected schedule -> Return to scheduling fields.
- Administrator is not ready -> Save as draft or discard explicitly.
- Activation fails -> Preserve definition -> Allow retry.
- Existing report duplicated -> Explain similarity -> Offer edit existing or continue with confirmation.

### Flowchart

```mermaid
flowchart TD
    A["Start: Scheduled reports page"] --> B["Choose Create report"]
    B --> C["Select metrics, filters, comparison, and format"]
    C --> D["Enter approved recipients, frequency, time, and time zone"]
    D --> E{"Definition valid and authorized?"}
    E -->|"No"| F["Explain affected fields and preserve input"]
    F --> C
    E -->|"Possible duplicate"| G["Offer Edit existing or Continue"]
    G --> E
    E -->|"Yes"| H["Preview scope and next delivery"]
    H --> I{"Activate now?"}
    I -->|"No"| J{"Save draft?"}
    J -->|"Yes"| K["Safe recovery: Draft saved"]
    J -->|"No"| L["Clear exit: Discard explicitly"]
    I -->|"Yes"| M{"Activation successful?"}
    M -->|"No"| N["Preserve definition and offer Retry"]
    N --> I
    M -->|"Yes"| O["Success: Active schedule and next run"]
```

## Flow 19: Inspect POS integration health — Phase 2 administrator panel

- **User:** Administrator
- **Goal:** Confirm that external orders are arriving and reconciling correctly
- **Start:** Integration health page opens
- **Success:** Integration is confirmed healthy or a recoverable issue is identified

### Happy path

1. Administrator reviews connection, last event, delay, and reconciliation status.
2. Administrator selects a warning or failed event when present.
3. System shows the affected source record and safe diagnostic details.
4. Administrator chooses an allowed recovery action.
5. System confirms the action and updates status.

### Alternative and error paths

- POS not yet connected -> Show simulator/readiness status and remaining setup steps.
- Connection unavailable -> Explain last successful contact -> Offer retry or support escalation.
- Event failed -> Show reason -> Offer permitted replay after correction.
- Duplicate event -> Show that it was safely ignored -> No recovery required.
- Reconciliation mismatch -> Link to the affected order or mapping -> Return after correction.
- Administrator lacks replay permission -> Keep diagnostics visible -> Explain who can act.

### Flowchart

```mermaid
flowchart TD
    A["Start: Integration health page"] --> B["Review connection, last event, delay, and reconciliation"]
    B --> C{"POS connected?"}
    C -->|"No"| D["Show simulator readiness and remaining setup"]
    C -->|"Yes"| E{"Warning or failed event?"}
    E -->|"No"| F["Success: Integration confirmed healthy"]
    E -->|"Yes"| G["Open diagnostic details"]
    G --> H{"Problem type?"}
    H -->|"Duplicate"| I["Show safely ignored result"]
    I --> F
    H -->|"Mapping mismatch"| J["Open affected order or mapping"]
    J --> B
    H -->|"Replayable failure"| K{"User permitted to replay?"}
    K -->|"No"| L["Explain who can act and retain diagnostics"]
    K -->|"Yes"| M["Correct cause and request controlled replay"]
    M --> N{"Replay successful?"}
    N -->|"No"| G
    N -->|"Yes"| F
```

## Flow 20: Review audit history — Phase 2 administrator panel

- **User:** Administrator
- **Goal:** Verify who changed an operational or security setting
- **Start:** Audit history page opens
- **Success:** Relevant immutable audit event is visible

### Happy path

1. Administrator chooses date, actor, action, or record filters.
2. System returns matching audit events.
3. Administrator selects an event.
4. System displays actor, time, affected record, old/new summary, and correlation context.
5. Administrator returns to results with filters retained.

### Alternative and error paths

- No results -> Explain empty result -> Offer broader filters.
- Event details restricted -> Explain permission limitation -> Show permitted metadata.
- Related record unavailable -> Keep audit event visible -> Explain record unavailability.
- Network failure -> Preserve filters -> Allow retry.

### Flowchart

```mermaid
flowchart TD
    A["Start: Audit history page"] --> B["Choose date, actor, action, or record filters"]
    B --> C{"Results found?"}
    C -->|"No"| D["Explain empty result and offer broader filters"]
    D --> B
    C -->|"Yes"| E["Select an audit event"]
    E --> F{"Details permitted?"}
    F -->|"No"| G["Explain restriction and show allowed metadata"]
    G --> H["Return to results with filters retained"]
    F -->|"Yes"| I["Show actor, time, record, change summary, and correlation"]
    I --> J{"Related record available?"}
    J -->|"No"| K["Keep audit event visible and explain unavailability"]
    K --> H
    J -->|"Yes"| L["Review related record"]
    L --> H
    H --> M["Success: Relevant audit evidence reviewed"]
```

## Flow 21: Analyze operational performance

- **User:** Analyst
- **Goal:** Explain a period of slow preparation
- **Start:** Operations analytics page opens
- **Success:** Analyst reaches a supported conclusion or identifies insufficient data

### Happy path

1. Analyst selects date, daypart, station, and item filters.
2. System displays volume, queue delay, preparation time, medians, and percentiles.
3. Analyst checks sample size and data-quality status.
4. Analyst selects a slow interval, station, or item.
5. System opens the corresponding filtered orders.
6. Analyst selects an order and reviews its timeline.
7. Analyst returns to analytics with filters retained.

### Alternative and error paths

- No data -> Explain empty period -> Offer changed or cleared filters.
- Data incomplete -> Identify affected source and period -> Allow analyst to continue with warning or change filters.
- Sample too small -> Explain limitation -> Offer broader period or grouping.
- Order unavailable -> Return to filtered results without losing analysis state.
- Analyst lacks detailed employee permission -> Show aggregate operational data without restricted identity.
- Network failure -> Preserve filters -> Allow retry.

### Flowchart

```mermaid
flowchart TD
    A["Start: Operations analytics"] --> B["Select date, daypart, station, and item filters"]
    B --> C{"Data available?"}
    C -->|"No"| D["Explain empty period and offer changed filters"]
    D --> B
    C -->|"Yes but incomplete"| E["Show affected source, period, and quality warning"]
    E --> F{"Continue cautiously?"}
    F -->|"No"| B
    F -->|"Yes"| G
    C -->|"Yes"| G["Review volume, queue delay, preparation time, median, and percentiles"]
    G --> H{"Sample sufficient?"}
    H -->|"No"| I["Explain limitation and offer broader scope"]
    I --> B
    H -->|"Yes"| J["Select slow interval, station, or item"]
    J --> K["Open filtered supporting orders"]
    K --> L{"Order available and permitted?"}
    L -->|"No"| K
    L -->|"Yes"| M["Review order timeline"]
    M --> N["Success: Return with analysis filters retained"]
```

## Flow 22: Analyze employee workload

- **User:** Analyst
- **Goal:** Compare employee workload with appropriate operational context
- **Start:** Employee/workload analytics opens
- **Success:** Analyst sees volume, item mix, station load, exceptions, and timing together

### Happy path

1. Analyst selects a period, station, shift/daypart, and permitted employees.
2. System checks access and sample sufficiency.
3. System shows workload volume, item mix, queue conditions, exceptions, and timing distributions.
4. Analyst selects a result for supporting tickets.
5. System opens filtered orders.
6. Analyst reviews relevant timelines and returns to the contextual analysis.

### Alternative and error paths

- Employee-level access denied -> Explain restriction -> Offer aggregate operations analytics.
- Sample too small -> Explain why comparison is unreliable -> Offer broader filters.
- Workloads not comparable -> Show item mix or station differences -> Avoid a single rank.
- Missing events -> Display a data-quality warning -> Allow filter change or cautious continuation.
- Employee record inactive -> Retain historical results while clearly showing status.

### Flowchart

```mermaid
flowchart TD
    A["Start: Employee workload analytics"] --> B{"Employee-level access allowed?"}
    B -->|"No"| C["Explain restriction and open aggregate operations analytics"]
    B -->|"Yes"| D["Select period, station, daypart, and employees"]
    D --> E{"Comparable, sufficient, and complete data?"}
    E -->|"Small sample"| F["Explain unreliability and offer broader filters"]
    F --> D
    E -->|"Not comparable"| G["Show item mix and station differences; do not rank"]
    G --> D
    E -->|"Incomplete"| H["Show quality warning and offer change or cautious continuation"]
    H --> I{"Continue?"}
    I -->|"No"| D
    I -->|"Yes"| J
    E -->|"Yes"| J["Review volume, item mix, queue load, exceptions, and timing"]
    J --> K{"Need supporting tickets?"}
    K -->|"No"| L["Success: Contextual workload view"]
    K -->|"Yes"| M["Open filtered orders and selected timeline"]
    M --> L
```

## Flow 23: Analyze item performance

- **User:** Analyst
- **Goal:** Identify items or categories associated with long preparation times
- **Start:** Item analytics opens
- **Success:** Item timing is understood with complexity, volume, and station context

### Happy path

1. Analyst selects a period, station, category, or item.
2. System displays volume and timing distributions.
3. Analyst compares similar items or categories.
4. Analyst selects one item.
5. System opens relevant orders and tickets.
6. Analyst reviews exceptions and returns to item analytics.

### Alternative and error paths

- Item unmapped -> Explain missing mapping -> Show available source label and data-quality warning.
- No comparable items -> Explain limitation -> Offer category or broader period.
- Low sample -> Explain limitation -> Offer broader filters.
- Source item renamed -> Show mapping history rather than splitting results silently.
- Network failure -> Preserve filters -> Allow retry.

### Flowchart

```mermaid
flowchart TD
    A["Start: Item analytics"] --> B["Select period, station, category, or item"]
    B --> C{"Mapped data available?"}
    C -->|"Unmapped"| D["Show source label and data-quality warning"]
    D --> E["Offer mapping history or different filters"]
    E --> B
    C -->|"No data"| F["Explain empty result and offer broader filters"]
    F --> B
    C -->|"Yes"| G["Show volume and timing distributions"]
    G --> H{"Comparable sample sufficient?"}
    H -->|"No"| I["Explain limitation and offer category or broader period"]
    I --> B
    H -->|"Yes"| J["Select an item"]
    J --> K["Open relevant orders and tickets"]
    K --> L["Review exceptions and preparation context"]
    L --> M["Success: Return to item analytics with filters retained"]
```

## Flow 24: Analyze guest reviews

- **User:** Analyst
- **Goal:** Understand feedback trends without overstating order or employee attribution
- **Start:** Review analytics opens
- **Success:** Analyst sees review patterns with match confidence visible

### Happy path

1. Analyst selects a period, rating, table, or match-status filter.
2. System displays review distribution, response volume, themes, and confidence.
3. Analyst selects a review.
4. System shows review details and match method.
5. Analyst opens the matched order only when the match is sufficiently supported.
6. Analyst returns to review analytics.

### Alternative and error paths

- No reviews -> Explain empty result -> Offer broader filters.
- Review unmatched -> Show unmatched state without employee attribution.
- Multiple candidate orders -> Show ambiguity and confidence rather than forcing a match.
- Review text restricted -> Show allowed aggregate information.
- Matched order unavailable -> Keep review visible -> Explain unavailable order.

### Flowchart

```mermaid
flowchart TD
    A["Start: Review analytics"] --> B["Select period, rating, table, or match status"]
    B --> C{"Reviews found?"}
    C -->|"No"| D["Explain empty result and offer broader filters"]
    D --> B
    C -->|"Yes"| E["Show rating distribution, volume, themes, and confidence"]
    E --> F["Select a review"]
    F --> G{"Review details permitted?"}
    G -->|"No"| H["Show allowed aggregate information"]
    H --> E
    G -->|"Yes"| I{"Order match sufficiently supported?"}
    I -->|"No match"| J["Show unmatched state without employee attribution"]
    J --> E
    I -->|"Ambiguous"| K["Show candidates and confidence without forcing a match"]
    K --> E
    I -->|"Yes"| L{"Matched order available?"}
    L -->|"No"| M["Keep review visible and explain unavailable order"]
    M --> E
    L -->|"Yes"| N["Open matched order timeline with match method"]
    N --> O["Success: Return to review analytics"]
```

## Flow 25: Export filtered analysis

- **User:** Analyst
- **Goal:** Download permitted filtered results
- **Start:** An analytics or order-results page has active filters
- **Success:** Export is generated and securely available

### Happy path

1. Analyst reviews the active filters and visible data-quality warnings.
2. Analyst chooses Export.
3. System shows fields, format, estimated scope, and permission limitations.
4. Analyst confirms.
5. System generates the export.
6. System provides a secure download and records the action.

### Alternative and error paths

- Analyst lacks export permission -> Explain restriction -> Return to analysis.
- Scope too large -> Explain limit -> Offer narrower filters or background export.
- Restricted fields included -> Remove or mask them -> Show the final permitted field list.
- Generation fails -> Preserve request -> Allow retry.
- Link expires -> Explain expiration -> Allow regeneration if still permitted.
- Analyst cancels -> Return to analysis with filters unchanged.

### Flowchart

```mermaid
flowchart TD
    A["Start: Filtered analysis or order results"] --> B["Choose Export"]
    B --> C{"Export permission granted?"}
    C -->|"No"| D["Explain restriction and return to analysis"]
    C -->|"Yes"| E["Review active filters, fields, format, scope, and warnings"]
    E --> F{"Scope and fields permitted?"}
    F -->|"Restricted fields"| G["Remove or mask fields and show final list"]
    G --> E
    F -->|"Too large"| H["Offer narrower filters or background export"]
    H --> E
    F -->|"Yes"| I{"Confirm export?"}
    I -->|"No"| J["Clear exit: Return with filters unchanged"]
    I -->|"Yes"| K{"Generation successful?"}
    K -->|"No"| L["Preserve request and offer Retry"]
    L --> I
    K -->|"Yes"| M["Provide secure time-limited download and record action"]
    M --> N["Success: Export available"]
```

## Flow 26: Submit a guest review

- **User:** Guest
- **Goal:** Submit feedback for the current table visit
- **Start:** Guest scans a table QR code
- **Success:** Review is accepted and confirmation is visible

### Happy path

1. System validates the table QR token.
2. Guest selects an overall rating.
3. Guest optionally selects category ratings, tags, or enters text.
4. Guest reviews the privacy information.
5. Guest submits the review.
6. System validates and accepts it.
7. System shows confirmation.

### Alternative and error paths

- QR token invalid or expired -> Explain problem -> Offer rescan or ask staff.
- Required rating missing -> Explain required input -> Preserve other answers.
- Text exceeds allowed length -> Explain limit -> Preserve editable text.
- Service unavailable -> Preserve answers for the current browser session -> Offer retry or clear exit.
- Review session already submitted -> Show the existing confirmation without duplicating the review.
- Guest cancels -> Leave without submission or unexpected data loss.
- Order match uncertain -> Accept review -> Store uncertain or unmatched status without telling the guest it is definitely linked.

### Flowchart

```mermaid
flowchart TD
    A["Start: Guest scans table QR"] --> B{"QR token valid?"}
    B -->|"No"| C["Explain invalid or expired code"]
    C --> D["Rescan, ask staff, or exit safely"]
    B -->|"Yes"| E["Enter rating and optional approved details"]
    E --> F["Review privacy information and submit"]
    F --> G{"Input valid?"}
    G -->|"No"| H["Explain affected input and preserve answers"]
    H --> E
    G -->|"Yes"| I{"Service available?"}
    I -->|"No"| J["Preserve answers for session and offer Retry or Exit"]
    J --> I
    I -->|"Yes"| K{"Review session already submitted?"}
    K -->|"Yes"| L["Show existing confirmation without duplicate"]
    K -->|"No"| M["Store review with matched, uncertain, or unmatched status"]
    M --> L
    L --> N["Success: Review confirmation"]
```

## Flow 27: Sign out or end one worker's work session

- **User:** Administrator, analyst, or worker
- **Goal:** End the correct management session or individual worker session safely
- **Start:** User chooses Sign out or End work
- **Success:** The selected session is closed without incorrectly ending other workers' sessions or changing ticket history

### Happy path

1. User chooses Sign out or a worker chooses End my work.
2. System identifies the exact account or worker session being ended.
3. System checks for unsaved forms, pending worker actions, accepted sub-tickets, and an active default tablet/station assignment.
4. User reviews the effect and confirms.
5. For management, system closes the authenticated session. For a worker, system ends their active tablet assignment and then their one bar-level work session.
6. System clears any temporary quick-switch identity belonging to that worker.
7. System opens the correct access page or refreshes the shared tablet's worker start/queue view.

### Alternative and error paths

- Unsaved management form -> Offer Stay or Discard before signing out.
- Worker action still pending -> Confirm its server result or explain recovery before ending the session.
- Worker is a tablet default -> End only that tablet assignment; other tablets assigned to the same station remain unchanged.
- Worker has accepted active sub-tickets -> Prevent normal End work until the employee finishes them or an administrator reassigns them with a reason.
- Other workers remain on shift -> Keep their work sessions and tablet assignments active.
- User cancels -> Return to the current page with session unchanged.
- Sign-out request cannot reach service -> Clear local protected state safely -> Retry server invalidation when possible.

### Flowchart

```mermaid
flowchart TD
    A["Start: Sign out or End my work"] --> B{"Management or worker?"}
    B -->|"Management"| C{"Unsaved form?"}
    C -->|"Yes"| D["Offer Stay or Discard"]
    D --> E{"Continue?"}
    E -->|"No"| F["Safe recovery: Keep session unchanged"]
    C -->|"No"| G["Confirm management sign-out"]
    E -->|"Yes"| G
    B -->|"Worker"| H["Identify exact worker session"]
    H --> I{"Pending action, accepted sub-ticket,<br/>or active tablet assignment?"}
    I -->|"Yes"| J["Resolve pending result<br/>Finish or reassign accepted work<br/>Explain tablet coverage effect"]
    I -->|"No"| K["Confirm End my work"]
    J --> K
    K --> L{"Continue?"}
    L -->|"No"| F
    L -->|"Yes"| M["End this worker's tablet assignment and work session<br/>Clear temporary action identity"]
    G --> N["Close management session"]
    M --> O["Keep other sessions and tablet assignments active<br/>Return this tablet to worker login"]
    N --> P["Success: Correct access page"]
    O --> P
```

## Flow 28: Accept the next station sub-ticket through Version 1 quick switch

- **User:** Eligible on-shift worker
- **Goal:** Accept the next eligible station sub-ticket under their own identity without changing either worker's tablet coverage
- **Start:** The queue displays its next sub-ticket and **Accept next as Peter**, but another on-shift employee will accept it
- **Success:** The selected employee becomes responsible for the sub-ticket and the current tablet default remains unchanged

### Happy path

1. The station queue shows the complete next-sub-ticket preview and **Accept next as Peter**, using this tablet's default worker.
2. Marc, who is performing the action, selects the worker name or **Not Peter?**.
3. System lists active employees who have an open work session and are logged in on another active tablet assignment.
4. Marc selects his own name; Version 1 does not ask him to re-enter his PIN or password.
5. Interface changes the button to **Accept next as Marc** and states that this is a one-action selection.
6. Marc submits the queue-level acceptance without opening or selecting a sub-ticket.
7. System validates Marc's account, work session, and other tablet assignment, then atomically confirms that the displayed sub-ticket is still first in the station queue.
8. System accepts that sub-ticket, records Marc as the exclusive responsible employee, and records `QUICK_SWITCH_NO_CREDENTIAL`, device, and station.
9. Interface clears the temporary selection and returns future new-ticket recommendations to this tablet's default worker.

### Alternative and error paths

- Marc cancels the picker -> Close it -> Keep the queue and tablet default unchanged.
- Marc is not listed -> Explain that quick switch requires an active account, open work session, and another active tablet assignment -> Offer roster retry or manager assistance.
- Wrong worker selected -> Return to the worker list before submitting -> Do not record an action.
- Version 1 does not re-request a PIN or password -> Clearly display the selected name and require deliberate confirmation before submission.
- Work session, tablet assignment, or account status changed -> Prevent acceptance -> Refresh the on-shift roster -> Allow another worker or manager assistance.
- Displayed next sub-ticket was claimed, changed, rerouted, or cancelled -> Accept nothing -> Refresh the next preview -> Require a new tap.
- Network fails after submit -> Show the action as pending -> Confirm the authoritative result before allowing a duplicate submission.
- Quick-switch selection expires before submit -> Return the proposed actor to the tablet default -> Allow fresh selection.
- Sub-ticket is already accepted -> Do not offer quick switch or an employee picker for Finish -> Show **Finish as [responsible employee]** or the administrator reassignment path.

### Flowchart

```mermaid
flowchart TD
    A["Start: Queue shows next preview<br/>Accept next as Peter"] --> B{"Is Peter accepting?"}
    B -->|"Yes"| C["Tap Accept next as Peter"]
    B -->|"No"| D["Open on-shift worker picker"]
    D --> E{"Cancel?"}
    E -->|"Yes"| F["Clear exit: Keep queue and tablet default unchanged"]
    E -->|"No"| G["Marc selects his own name"]
    H["Show Accept next as Marc<br/>Do not re-enter PIN or password"] --> I{"Open work session, other active tablet,<br/>and active account?"}
    G --> H
    I -->|"No"| J["Explain problem<br/>Retry, choose another worker, or request help"]
    J --> D
    C --> K
    I -->|"Yes"| K{"Displayed sub-ticket still first and eligible?"}
    K -->|"No"| L["Accept nothing and refresh next preview"]
    L --> M["Safe recovery: Require a new tap"]
    M --> A
    K -->|"Yes"| N["Confirm one-action Accept next as Marc"]
    N --> O{"Submit action?"}
    O -->|"No"| F
    O -->|"Yes"| P{"Action result confirmed?"}
    P -->|"No"| Q["Show pending or failure<br/>Confirm result before retry"]
    Q --> K
    P -->|"Yes"| R["Record Marc as responsible employee<br/>Record QUICK_SWITCH_NO_CREDENTIAL"]
    R --> S["Clear temporary actor<br/>Keep Peter as tablet default"]
    S --> T["Success: Accepted work and refreshed queue"]
```

## Flow 29: Change the tablet's default worker or station

- **User:** Active worker
- **Goal:** Replace the current tablet assignment through a validated login
- **Start:** Tablet queue shows its current station and tablet default worker
- **Success:** A new active tablet/station assignment is visible and future actions recommend the newly logged-in worker

### Happy path

1. Marc chooses **Change worker or station** on the tablet.
2. System explains that the current tablet assignment will end but Peter's bar-level work session and historical actions remain unchanged.
3. Marc enters his username and PIN or password.
4. System validates the credential, confirms Marc is active, and confirms he is not the default on another active tablet assignment.
5. System loads all active stations.
6. Marc selects a station and confirms.
7. System ends the previous tablet assignment, creates the new one, and makes Marc this tablet's default.
8. Queue header and new-ticket actions show the selected station and recommend Marc.

### Alternative and error paths

- Marc cancels -> Return to the existing queue with Peter still the tablet default.
- Marc inactive, credentials invalid, or no station active -> Create no assignment -> Explain why and allow another login.
- Marc is already default elsewhere -> Require ending the other assignment or cancel.
- Peter has pending actions or accepted sub-tickets -> Do not erase them -> Require reconciliation or administrator reassignment where necessary.
- Another login changes the tablet first -> Show the current assignment -> Let Marc restart or cancel.
- Save fails -> Keep the previous authoritative tablet assignment -> Preserve safe selection -> Allow retry.

### Flowchart

```mermaid
flowchart TD
    A["Start: Queue shows station and Peter as tablet default"] --> B["Choose Change worker or station"]
    B --> C["Explain effect<br/>Current tablet assignment ends<br/>Peter's work session and history remain"]
    C --> D{"Continue?"}
    D -->|"No"| E["Clear exit: Existing assignment remains"]
    D -->|"Yes"| F["Marc enters username and PIN or password"]
    F --> G{"Credentials valid, Marc active,<br/>and not default elsewhere?"}
    G -->|"No"| H["Explain restriction<br/>Resolve other assignment or use another worker"]
    H --> E
    G -->|"Yes"| I["Load all active stations"]
    I --> J{"Station selected and assignment unchanged?"}
    J -->|"No"| C
    J -->|"Yes"| K["Confirm new tablet assignment"]
    K --> L{"Save successful?"}
    L -->|"No"| M["Keep previous assignment and offer Retry"]
    M --> K
    L -->|"Yes"| N["End previous assignment<br/>Create selected station assignment<br/>Set Marc as tablet default"]
    N --> O["Success: Correct queue and future actions recommend Marc"]
```

## Flow 30: Monitor active workers and station coverage — Phase 2 administrator panel

- **User:** Administrator
- **Goal:** Confirm that every active station has suitable worker coverage
- **Start:** Live service and workforce coverage page opens
- **Success:** Tablet-based coverage is understood and any needed staffing or sub-ticket recovery path is clear

### Happy path

1. Administrator reviews active stations, assigned tablets, each tablet default worker, on-shift workers, and uncovered warnings.
2. Administrator filters to uncovered or attention-needed stations.
3. Administrator selects a station.
4. System shows active tablet/station assignments, recent assignment changes, and active on-shift workers.
5. If coverage is missing, administrator follows the staffing response and asks an active employee to log in on a registered tablet and select the station.
6. If an accepted sub-ticket is stuck, administrator opens its timeline and uses the current reason-required manager reassignment flow.
7. System refreshes the authoritative coverage and responsibility state.

### Alternative and error paths

- No stations need attention -> Show a clear covered state -> Allow return to all live service activity.
- Administrator cannot create or end worker work sessions -> Keep coverage visible -> Direct the actual employee to use the tablet login flow.
- No active worker or registered tablet -> Keep station marked uncovered -> Follow the documented staffing fallback.
- Tablet assignment changes during review -> Show the new authoritative assignment -> Refresh before another action.
- Reassignment replacement becomes unavailable -> Preserve the original responsible employee -> Require another active on-shift selection or cancel.
- Reassignment save fails -> Keep the previous responsibility -> Preserve the reason and offer retry or cancel.

### Flowchart

```mermaid
flowchart TD
    A["Start: Live service and workforce coverage"] --> B["Review stations, active tablet assignments,<br/>tablet defaults, on-shift workers, and warnings"]
    B --> C["Filter uncovered or attention-needed stations"]
    C --> D{"Station needs attention?"}
    D -->|"No"| E["Success: Coverage understood<br/>Return to all live activity"]
    D -->|"Yes"| F["Open station coverage and active sub-tickets"]
    F --> G{"Missing coverage or stuck responsibility?"}
    G -->|"Missing coverage"| H{"Active worker and registered tablet available?"}
    H -->|"No"| I["Keep station uncovered<br/>Follow staffing fallback"]
    H -->|"Yes"| J["Worker logs in on tablet and selects station"]
    J --> K["Refresh authoritative tablet assignment"]
    G -->|"Stuck responsibility"| L["Open current timeline reassignment<br/>Require reason and active on-shift replacement"]
    L --> M{"Save successful?"}
    M -->|"No"| N["Keep previous responsibility and offer Retry"]
    N --> L
    M -->|"Yes"| O["Preserve original acceptance<br/>Set new responsible employee"]
    I --> P["Success: Coverage state and response understood"]
    K --> P
    O --> P
```


## Flow 31: Reassign an accepted station sub-ticket

- **User:** Manager or administrator with reassignment permission
- **Goal:** Transfer responsibility safely when the accepting employee cannot finish
- **Start:** Permitted manager opens an accepted sub-ticket from its protected timeline
- **Success:** One active on-shift replacement becomes responsible, the reason is recorded, and the original acceptance remains visible

### Happy path

1. Manager reviews the current responsible employee and sub-ticket state.
2. Manager chooses Reassign responsibility.
3. Manager enters a required reason.
4. System lists active employees with open work sessions.
5. Manager selects a replacement.
6. System shows the original responsibility, proposed replacement, and effect on completion.
7. Manager confirms.
8. System preserves the original acceptance, records the reassignment, and sets one new current responsible employee.
9. The ticket now displays **Finish as [replacement employee]** with no employee picker. The replacement may finish only while their WorkSession remains open and they remain responsible.

### Alternative and error paths

- Manager lacks permission -> Keep the timeline read-only -> Explain who may reassign.
- Sub-ticket is no longer active -> Show the authoritative state -> Return to the timeline.
- Reason missing -> Explain that reassignment requires a reason -> Preserve the selection.
- No active on-shift replacement -> Keep the original responsibility -> Offer roster refresh or documented service fallback.
- Selected employee becomes inactive or off shift -> Refresh candidates -> Require another selection.
- Sub-ticket changes concurrently -> Show the current state -> Require a fresh decision.
- Administrator cancels -> Keep the original responsible employee unchanged.
- Save fails -> Preserve the reason and selection -> Offer retry or cancel.

### Flowchart

```mermaid
flowchart TD
    A["Start: Accepted sub-ticket timeline"] --> B["Review current responsible employee and state"]
    B --> C{"Reassignment permitted and still needed?"}
    C -->|"No permission"| D["Explain restriction<br/>Keep investigation available"]
    C -->|"No longer needed"| E["Clear exit: Keep current responsibility"]
    C -->|"Yes"| F["Enter required reassignment reason"]
    F --> G{"Reason valid?"}
    G -->|"No"| H["Explain requirement and preserve input"]
    H --> F
    G -->|"Yes"| I["Load active employees with open work sessions"]
    I --> J{"Replacement available?"}
    J -->|"No"| K["Keep original responsibility<br/>Refresh roster or use service fallback"]
    K --> I
    J -->|"Yes"| L["Select replacement and review effect"]
    L --> M{"Sub-ticket unchanged and confirm?"}
    M -->|"No or changed"| B
    M -->|"Yes"| N{"Save successful?"}
    N -->|"No"| O["Preserve reason and selection<br/>Offer Retry or Cancel"]
    O --> M
    N -->|"Yes"| P["Preserve original acceptance<br/>Record reason and new responsible employee"]
    P --> Q["Success: Show Finish as replacement employee<br/>No employee picker"]
```

## Flow 32: Configure establishment time and business-day rules — Phase 2 administrator panel

- **User:** Administrator
- **Goal:** Ensure displayed times, service-day grouping, and schedules use the bar's approved local rules
- **Start:** Bar settings page opens
- **Success:** Valid IANA time zone, business-day cutoff, and operating hours are saved

### Happy path

1. Administrator reviews the current establishment time zone, cutoff, and operating hours.
2. Administrator selects an IANA time zone.
3. Administrator enters the business-day cutoff and operating hours, including hours crossing midnight when needed.
4. System previews how example UTC times map to local display and business days.
5. Administrator reviews the effect and confirms.
6. System saves the configuration and records an audit event.
7. Historical UTC timestamps remain unchanged while display and grouping use the approved configuration.

### Alternative and error paths

- Invalid time-zone name -> Explain the required IANA format -> Preserve other settings.
- Invalid or overlapping operating hours -> Explain the problem -> Return to the affected fields.
- Cutoff produces an unexpected business day -> Show examples -> Allow correction or cancel.
- User cancels -> Keep the existing configuration unchanged.
- Configuration changes concurrently -> Show the current saved version -> Require review before resubmission.
- Save fails -> Preserve safe input -> Allow retry or cancel.

### Flowchart

```mermaid
flowchart TD
    A["Start: Bar settings"] --> B["Review IANA time zone,<br/>business-day cutoff, and operating hours"]
    B --> C["Enter proposed configuration"]
    C --> D{"Values valid?"}
    D -->|"No"| E["Explain affected fields and preserve safe input"]
    E --> C
    D -->|"Yes"| F["Preview local display and business-day examples"]
    F --> G{"Confirm effect?"}
    G -->|"No"| H["Clear exit: Keep existing configuration"]
    G -->|"Yes"| I{"Configuration changed concurrently?"}
    I -->|"Yes"| J["Show current saved version and require review"]
    J --> B
    I -->|"No"| K{"Save successful?"}
    K -->|"No"| L["Preserve input and offer Retry or Cancel"]
    L --> G
    K -->|"Yes"| M["Record configuration and audit event<br/>Keep historical UTC timestamps unchanged"]
    M --> N["Success: Local display and business-day rules active"]
```

## Flow 33: Link an external POS employee reference — Phase 2 administrator panel

- **User:** Administrator
- **Goal:** Connect a POS server identity to an internal employee without confusing source activity with authenticated worker activity
- **Start:** External employee mappings page opens
- **Success:** The optional link is saved while the original POS identity and link history remain traceable

### Happy path

1. Administrator filters external employee references by POS connection, identifier, name, or link status.
2. Administrator selects an external reference.
3. System displays the original source identifier and source-provided name.
4. Administrator chooses an internal employee or deliberately leaves the reference unlinked.
5. System explains that linking does not create an account or rewrite historical POS activity.
6. Administrator confirms.
7. System saves the new link state and its history.

### Alternative and error paths

- Source connection unavailable -> Show the last synchronized references -> Allow retry.
- External reference no longer active -> Preserve historical identity -> Allow linking only when policy permits.
- Internal employee not found or inactive -> Explain the limitation -> Choose another employee or remain unlinked.
- Potential duplicate link -> Show existing links -> Require an explicit permitted decision.
- Administrator cancels -> Keep the current link unchanged.
- Save fails -> Preserve the proposed employee -> Allow retry or cancel.

### Flowchart

```mermaid
flowchart TD
    A["Start: External employee mappings"] --> B["Filter and select POS employee reference"]
    B --> C["Show original source connection,<br/>identifier, name, and current link"]
    C --> D{"Link to internal employee?"}
    D -->|"No"| E["Keep or set reference as unlinked"]
    D -->|"Yes"| F["Select internal employee"]
    F --> G{"Employee available and link permitted?"}
    G -->|"No"| H["Explain conflict<br/>Choose another employee or remain unlinked"]
    H --> D
    G -->|"Yes"| I["Explain that source history and account identity stay separate"]
    E --> J{"Confirm link state?"}
    I --> J
    J -->|"No"| K["Clear exit: Keep current link"]
    J -->|"Yes"| L{"Save successful?"}
    L -->|"No"| M["Preserve proposal and offer Retry or Cancel"]
    M --> J
    L -->|"Yes"| N["Save link history<br/>Preserve original POS identity"]
    N --> O["Success: Optional mapping visible"]
```

## Flow 34: Reopen an accidentally completed station sub-ticket

- **User:** Manager or administrator with reopen permission
- **Goal:** Return mistakenly completed work to the responsible worker without deleting the original completion
- **Start:** Permitted manager opens a completed sub-ticket from its protected timeline
- **Success:** A separate audited reopen event restores the ticket to accepted work on W02

### Happy path

1. Manager reviews the completed sub-ticket and its original completion event.
2. Manager chooses **Reopen ticket**.
3. Manager enters a required correction reason.
4. System shows the current responsible employee and explains that the original completion remains in history.
5. Manager confirms against the current ticket version.
6. System appends workflow and audit events and restores the ticket's current state to `ACCEPTED`.
7. W02 shows the accepted-work card and **Finish as [responsible employee]** again.

### Alternative and error paths

- Manager lacks permission -> Keep the timeline read-only -> Explain who may reopen.
- Ticket is not completed -> Show its authoritative state -> Offer the relevant permitted action or clear exit.
- Reason missing -> Explain that reopen requires a reason -> Preserve the rest of the form.
- Responsible employee's WorkSession is closed -> Reopen the ticket but show it as blocked -> Require session restoration or Flow 31 reassignment before Finish.
- Ticket version changed -> Refresh the timeline -> Require a fresh decision.
- Manager cancels -> Keep the completed state unchanged.
- Save fails -> Preserve the reason where safe -> Allow retry or cancel.
- Worker asks to undo Finish -> Explain that Version 1 has no worker Undo -> Direct the request to a permitted manager.

### Flowchart

```mermaid
flowchart TD
    A["Start: Completed sub-ticket timeline"] --> B{"Manager has reopen permission?"}
    B -->|"No"| C["Keep timeline read-only<br/>Explain permission requirement"]
    B -->|"Yes"| D["Choose Reopen ticket"]
    D --> E["Enter required correction reason"]
    E --> F{"Reason valid and ticket still completed?"}
    F -->|"No reason"| G["Explain requirement and preserve input"]
    G --> E
    F -->|"State changed"| H["Refresh authoritative timeline<br/>Require a fresh decision"]
    H --> A
    F -->|"Yes"| I{"Confirm reopen?"}
    I -->|"No"| A
    I -->|"Save failed"| J["Preserve reason and offer Retry or Cancel"]
    J --> I
    I -->|"Yes"| K["Append REOPENED workflow and audit events<br/>Restore current state to ACCEPTED"]
    K --> L{"Responsible employee has open WorkSession?"}
    L -->|"No"| M["Show accepted but blocked<br/>Restore session or use Flow 31"]
    L -->|"Yes"| N["Success: W02 shows accepted work<br/>Finish as responsible employee"]
```

## Frontend design checkpoint

The following decisions are now locked for the first design:

1. A worker enters a unique username and PIN or password; successful authentication creates or resumes one bar-level work session and creates one active tablet/station assignment.
2. The logged-in employee is the default for that tablet; several tablets may cover the same station.
3. The queue displays the full preparation details of the next eligible new sub-ticket; workers do not select or open arbitrary new work before acceptance.
4. New work is accepted only through `Accept next as [employee]`, ordered in Version 1 by `station_available_at` and then sub-ticket ID.
5. Acceptance atomically verifies the displayed next sub-ticket. If the queue changed, nothing is accepted and a refreshed preview requires a new tap.
6. Version 1 quick switch does not re-request the selected worker's PIN or password, applies only to one `Accept next` action, and does not change coverage.
7. Acceptance is exclusive for the complete station sub-ticket.
8. W02 is the complete worker workspace. Accepted-work cards show `Finish as [responsible employee]` without a W03 details page, employee picker, second quick switch, or worker Undo.
9. Completion requires that employee to have an open WorkSession and remain responsible; another employee requires administrator reassignment.
10. Named Finish confirmation is accepted as deliberate but weaker-than-physical identity assurance in Version 1.
11. Reviews and scheduled reports are Should Have modules and do not block the core frontend milestone.
12. The broad administrator-only panel remains later frontend work. Flow 31 reassignment and Flow 34 reopen are current permission-controlled manager actions on M03; Flow 9 live monitoring is read-only.
13. Reusable elements will be extracted from real screens during implementation and do not need a separate reusable-panels wireframe section.
14. Every active worker may work at every active station. There is no Version 1 station-eligibility configuration.
15. Each bar uses its own PostgreSQL database; the same application and migrations are reused.

The following decisions remain open:

1. Which roles may see employee-level data, review text, exports, and detailed audit information.
2. Whether worker offline actions are prohibited or queued for later synchronization.
3. Which POS changes must interrupt preparation and require acknowledgement.
