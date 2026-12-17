# SPA Page Flowcharts

## Purpose

This document identifies the frontend views that need to be designed for the first bar. Each flowchart describes one user and one goal. The application is one React single-page application (SPA), but it uses different layouts and permissions for workers, management users, and guests.

The current Version 1 wireframe set covers shared access, the worker tablet, the management/analyst analytics hub, read-only live monitoring, manager ticket recovery, and guest review. The broad administrator-only configuration panel is intentionally deferred to later design.

The SPA sends commands and authoritative data requests through versioned REST APIs and receives live server-to-client queue updates through Server-Sent Events (SSE). The backend persists operational state in PostgreSQL; the browser never connects directly to the database.

On a shared worker tablet, four concepts must remain visibly separate:

- **Registered tablet:** an authorized device that may enter worker mode.
- **Active tablet station:** any active station type selected after a worker enters a valid username and PIN or password. Every active worker may work at every active station in Version 1. The assignment lasts until it is deliberately ended or replaced.
- **Tablet default worker:** the employee whose validated login created the active tablet/station assignment. This worker is recommended for new actions on that tablet.
- **Acting worker:** the employee selected for one permitted action. A Version 1 quick switch may choose another employee with an open work session and another active tablet assignment without asking them to re-enter their PIN or password.

Several tablets may select the same station and each may have a different tablet
default worker. There is no single global default worker for the station.

A quick switch applies only before acceptance of a new sub-ticket. It does not
sign anyone out, change tablet coverage, or count as simultaneous station
coverage. After acceptance, the responsible employee must normally finish the
sub-ticket; another employee requires administrator-controlled reassignment.
Changing the tablet default or station uses a deliberate new tablet login and
assignment, not a quick switch.

For accepted work, W02 continues to display the accepted-work card and its
completion control reads **Finish as [current responsible employee]**. There is
no W03 details page, employee picker, or second quick switch at Finish. The
backend allows completion only while the named employee has an open WorkSession
and remains responsible. This deliberate confirmation does not physically prove
who touched the shared tablet, which is an accepted Version 1 limitation.

For new work, W02 displays the complete preparation details of the next eligible sub-ticket directly in the queue. Version 1 orders it by `station_available_at` and then sub-ticket ID. The worker does not select or open a new ticket before acceptance; one tap on **Accept next as [employee]** asks the backend to atomically accept only the displayed next item. If the queue changed, nothing is accepted and the refreshed preview requires a new tap.

The page list intentionally avoids:

- a public sign-up page, because administrators create employee and analyst access;
- server work pages, because servers continue using the POS;
- duplicate administrator and analyst analytics dashboards, because both roles can share analytics views with different permissions;
- a broad Version 1 administrator-only configuration panel, because its frontend design is deferred;
- separate pages for every confirmation or error, because drawers, dialogs, banners, and page states are sufficient;
- a production page for the simulated order source, because that is a development and testing tool.

## User types

| User type | Meaning in this document | Main interface |
|---|---|---|
| Administrator | Owner or authorized manager with configuration and operational access | Management layout |
| Analyst | Read-only or export-limited user who investigates performance | Management layout with restricted navigation |
| Worker | Bartender or barista with an open bar-level work session and, when covering a station, one active default tablet/station assignment | Worker layout |
| Guest | Customer submitting optional feedback | Public review layout |

## SPA layout map

```mermaid
flowchart TD
    ROOT["SPA entry"] --> PUBLIC{"Public or authenticated route?"}

    PUBLIC -->|"Public"| REVIEW["Guest review<br/>/review/:tableToken"]
    PUBLIC -->|"Account access"| ACCESS["Access pages<br/>/sign-in<br/>/activate-account/:token<br/>/recover-access<br/>/reset-password/:token"]
    PUBLIC -->|"Protected"| SESSION{"Valid session?"}

    SESSION -->|"No"| ACCESS
    SESSION -->|"Yes"| ROLE{"Authorized role?"}

    ROLE -->|"Worker"| WORKER["Worker layout<br/>/work/start<br/>/work/queue<br/>Accept and Finish on W02<br/>Quick switch and coverage overlays"]
    ROLE -->|"Administrator"| ADMIN["Current management layout<br/>Analytics, account, and ticket recovery<br/>Broad configuration panel later"]
    ROLE -->|"Analyst"| ANALYST["Management layout<br/>Overview, orders, analytics, account"]
    ROLE -->|"No permission"| DENIED["Access denied<br/>/unauthorized"]

    ROOT --> UNKNOWN{"Known client route?"}
    UNKNOWN -->|"No"| NOTFOUND["Not found<br/>catch-all route"]
```

## Complete page inventory

Priority uses the project MoSCoW definitions. The design phase is stated separately where an important capability is intentionally not represented in the current wireframe set.

### Shared access and system views

| ID | View | Suggested route | Users | Priority | Design form |
|---|---|---|---|---|---|
| A01 | Sign in | `/sign-in` | Administrator, analyst | Must | Full page |
| A02 | Activate invited account | `/activate-account/:token` | Administrator, analyst | Must | Full page |
| A03 | Recover access | `/recover-access` | Administrator, analyst | Must | Full page |
| A04 | Set new password | `/reset-password/:token` | Administrator, analyst | Must | Full page |
| A05 | My account and security | `/account` | Administrator, analyst | Must | Full page |
| A06 | Access denied | `/unauthorized` | Authenticated users | Must | Full page/state |
| A07 | Not found | Catch-all route | Everyone | Must | Full page/state |

### Worker views

| ID | View | Suggested route | Users | Priority | Design form |
|---|---|---|---|---|---|
| W01 | Worker username plus PIN/password login / select any active station / create tablet assignment | `/work/start` | Worker | Must | Full tablet page |
| W02 | Complete live worker workspace: next-sub-ticket preview, **Accept next**, accepted-work cards, **Finish as [employee]**, active station, tablet default, and connectivity | `/work/queue` | Worker | Must | Primary tablet page; acceptance and completion happen here with no ticket-details navigation |
| W04 | Recent completed tickets | `/work/queue?view=recent` | Worker | Could | Queue tab, not a separate page |
| W05 | Version 1 quick switch for one **Accept next** action | No separate route | On-shift worker with another active tablet assignment | Must | Bottom sheet or dialog over W02 |
| W06 | Change tablet default worker or station assignment | No separate route | Active worker | Must | Credential and assignment confirmation over W02 |

### Shared administrator and analyst views

| ID  | View                               | Suggested route                        | Administrator | Analyst           | Priority |
|-----|------------------------------------|----------------------------------------|---------------|-------------------|----------|
| M01 | Read-only live and management overview | `/manage/overview`                  | Yes           | Yes               | Must     |
| M02 | Order and ticket search            | `/manage/orders`                       | Yes           | Yes               | Must     |
| M03 | Order/ticket timeline              | `/manage/orders/:orderId`              | Yes, including permitted recovery actions | Read-only | Must |
| M04 | Operations analytics               | `/manage/analytics/operations`         | Yes           | Yes               | Must     |
| M05 | Employee/workload analytics        | `/manage/analytics/employees`          | Yes           | Yes, if permitted | Must     |
| M06 | Item and category analytics        | `/manage/analytics/items`              | Yes           | Yes               | Must     |
| M07 | Review analytics and feedback list | `/manage/analytics/reviews`            | Yes           | Yes, if permitted | Should   |
| M08 | Manager ticket recovery: reassign accepted work or reopen a completion | No separate route | Yes, if permitted | No | Must; dialog or drawer over M03 |


### Later administrator-only views

These routes are reserved for the later administrator configuration panel and are not part of the current Version 1 wireframe set. Until that panel is implemented, configuration required for a pilot must use an authorized, documented operational setup process rather than an improvised public or worker-facing page. Manager reassignment and reopen are already available from M03 and are not part of this deferred list.

| ID | View | Suggested route | Priority | Design form |
|---|---|---|---|---|
| D01 | Advanced live service and tablet coverage administration | `/manage/live` | Later | Full page |
| D02 | Employees and access | `/manage/employees` | Must | List page |
| D03 | Employee details | `/manage/employees/:employeeId` | Must | Routable drawer or full page |
| D04 | Stations | `/manage/config/stations` | Must | Configuration page |
| D05 | Routing rules | `/manage/config/routing` | Must | Configuration page |
| D06 | Menu/POS item mappings | `/manage/config/menu-mappings` | Must for POS readiness | Configuration page |
| D07 | Registered tablets | `/manage/config/devices` | Must | Configuration page |
| D08 | Tables and QR codes | `/manage/config/tables` | Should | Configuration page |
| D09 | Scheduled reports | `/manage/reports` | Should | List page |
| D10 | Create or edit report | `/manage/reports/:reportId` | Should | Full page; use `new` for creation |
| D11 | Integration health and reconciliation | `/manage/integrations` | Must for POS rollout | Full page |
| D12 | Audit history | `/manage/audit` | Must | Full page |
| D13 | Bar settings: IANA time zone, business-day cutoff, and operating hours | `/manage/settings` | Must | Full page |
| D15 | External POS employee references and optional employee links | `/manage/config/employee-mappings` | Must for POS readiness | Configuration page |

### Guest views

| ID | View | Suggested route | Priority | Design form |
|---|---|---|---|---|
| G01 | Submit review | `/review/:tableToken` | Should | Public mobile page |
| G02 | Review submitted | Same route, submitted state | Should | Success state, not a new route |
| G03 | Invalid/expired QR | Same route, invalid-token state | Should | Recovery/exit state, not a new route |

## Navigation by role

```mermaid
flowchart LR
    ADMIN["Current administrator navigation"] --> AOV["Overview"]
    ADMIN --> AORD["Orders, timeline, and permitted recovery"]
    ADMIN --> AANA["Analytics"]
    ADMIN --> AACCOUNT["My account"]

    ADMIN2["Later administrator panel"] --> ALIVE["Advanced live service and coverage administration"]
    ADMIN2 --> APEOPLE["Employees"]
    ADMIN2 --> ACONFIG["Configuration"]
    ADMIN2 --> AREPORTS["Reports"]
    ADMIN2 --> AINT["Integrations"]
    ADMIN2 --> AAUDIT["Audit"]
    ADMIN2 --> ASET["Settings"]

    ANALYST["Analyst navigation"] --> NOV["Overview"]
    ANALYST --> NORD["Orders"]
    ANALYST --> NANA["Analytics"]
    ANALYST --> NACCOUNT["My account"]

    WORKER["Worker navigation"] --> WSTART["Login, join on-shift roster,<br/>and assign tablet station"]
    WORKER --> WQUEUE["W02 complete workspace<br/>Next preview, Accept, accepted cards, and Finish"]
    WQUEUE --> WSWITCH["Quick switch<br/>One Accept next action only"]
    WQUEUE --> WCHANGE["New tablet login<br/>Changes tablet default or station"]

    GUEST["Guest entry"] --> GREVIEW["Review form"]
    GREVIEW --> GRESULT["Confirmation or safe exit"]
```

The analyst uses the same overview, order, and analytics components as the administrator. Permissions determine which filters, employee details, review text, and export actions are visible.

W05 and W06 are overlay states inside W02, not additional pages. W03 is retired: accepted work and Finish remain on W02. Giving the overlays their own IDs ensures that they are designed and tested without creating unnecessary SPA routes.

## Worker identity and coverage flows

### Worker login and tablet/station assignment

```mermaid
flowchart TD
    START["Registered tablet opens worker login"] --> IDENTIFY["Enter username and PIN or password"]
    IDENTIFY --> ACTIVE{"Credentials valid and account active?"}
    ACTIVE -->|"No"| DENY["Explain invalid login or restriction<br/>Retry or request manager help"]
    DENY --> IDENTIFY
    ACTIVE -->|"Yes"| STATIONS["Load all active stations"]
    STATIONS --> AVAILABLE{"Active station available?"}
    AVAILABLE -->|"No"| EXIT["No coverage created<br/>Retry or exit safely"]
    AVAILABLE -->|"Yes"| SELECT["Employee selects one station type"]
    SELECT --> CONFLICT{"Employee already default on another active tablet?"}
    CONFLICT -->|"Yes"| RESOLVE["Explain conflict<br/>End previous assignment or cancel"]
    RESOLVE --> SELECT
    CONFLICT -->|"No"| CREATE["Create or resume bar-level work session<br/>Create tablet/station assignment"]
    CREATE --> DEFAULT["Logged-in employee becomes this tablet's default"]
    DEFAULT --> QUEUE["Open authoritative station queue"]
```

### Version 1 quick switch for one acceptance

```mermaid
flowchart TD
    TICKET["Queue shows full next preview<br/>Accept next as Peter"] --> ACTOR{"Is Peter accepting?"}
    ACTOR -->|"Yes"| SUBMIT["Tap Accept next as Peter"]
    ACTOR -->|"No"| PICKER["Open on-shift worker picker"]
    PICKER --> SELECT["Select Marc<br/>Do not re-enter PIN or password"]
    SELECT --> ELIGIBLE{"Marc has an open work session<br/>and another active tablet assignment?"}
    ELIGIBLE -->|"No"| RECOVER["Explain session or assignment problem<br/>Retry, choose another worker, or cancel"]
    RECOVER --> PICKER
    ELIGIBLE -->|"Yes"| CONFIRM["Button changes to Accept next as Marc"]
    CONFIRM --> SUBMIT2["Tap Accept next as Marc"]
    SUBMIT --> VERIFY{"Displayed ticket still first and eligible?"}
    SUBMIT2 --> VERIFY
    VERIFY -->|"No"| REFRESH["Accept nothing<br/>Refresh next preview and require a new tap"]
    REFRESH --> TICKET
    VERIFY -->|"Yes"| RECORDED["Record responsible employee,<br/>device, station, and identity method"]
    RECORDED --> RESET["Clear temporary actor<br/>Peter remains this tablet's default"]
    RESET --> SUCCESS["Accepted work and refreshed queue are visible"]
```

### Change the tablet default worker or station

```mermaid
flowchart TD
    QUEUE2["Queue shows current station and Peter as tablet default"] --> CHANGE["Choose Change worker or station"]
    CHANGE --> WARN["Explain that current tablet assignment will end<br/>Peter's bar-level work session stays open"]
    WARN --> DECIDE{"Continue?"}
    DECIDE -->|"No"| QUEUE2
    DECIDE -->|"Yes"| LOGIN["New employee logs in"]
    LOGIN --> CHECK{"Credentials valid, account active,<br/>and not default elsewhere?"}
    CHECK -->|"No"| DENY2["Explain restriction<br/>Retry or cancel"]
    DENY2 --> LOGIN
    CHECK -->|"Yes"| STATION["Select any active station type"]
    STATION --> UPDATE["End previous tablet assignment<br/>Create new assignment and default"]
    UPDATE --> DONE["Open the selected station queue"]
```

### Manager reassigns an accepted sub-ticket from the current timeline

```mermaid
flowchart TD
    LIVE["Manager opens the protected order/sub-ticket timeline"] --> SELECT2["Select accepted sub-ticket"]
    SELECT2 --> NEED{"Current responsible employee cannot finish?"}
    NEED -->|"No"| EXIT2["Leave responsibility unchanged"]
    NEED -->|"Yes"| REASON["Enter required reassignment reason"]
    REASON --> WORKER["Select active on-shift replacement"]
    WORKER --> VALID2{"Manager permission, open worker session,<br/>and ticket version valid?"}
    VALID2 -->|"No"| FIX["Explain problem<br/>Choose another worker or refresh"]
    FIX --> WORKER
    VALID2 -->|"Yes"| CONFIRM2["Confirm exceptional reassignment"]
    CONFIRM2 --> SAVE["Preserve original acceptance<br/>Set new responsible employee"]
    SAVE --> SUCCESS2["New responsible employee may finish"]
```

### Manager reopens an accidentally completed sub-ticket

```mermaid
flowchart TD
    OPENR["Manager opens completed sub-ticket timeline"] --> PERM{"Has reopen permission?"}
    PERM -->|"No"| READ["Keep timeline read-only<br/>Explain permission requirement"]
    PERM -->|"Yes"| REOPEN["Choose Reopen ticket"]
    REOPEN --> REASONR["Enter required correction reason"]
    REASONR --> CONFIRMR{"Confirm against current ticket version?"}
    CONFIRMR -->|"No"| OPENR
    CONFIRMR -->|"Stale or save failed"| REFRESHR["Preserve reason where safe<br/>Refresh and allow retry"]
    REFRESHR --> OPENR
    CONFIRMR -->|"Yes"| SAVER["Append REOPENED workflow and audit events<br/>Restore current state to ACCEPTED"]
    SAVER --> RESULT["Ticket returns to W02 for the responsible worker<br/>No worker Undo is offered"]
```

Quick switch is available for acceptance only. Once accepted, the responsible
employee must normally finish. The interface must direct exceptional ownership
changes to the manager reassignment flow. The backend validates every
actor, work session, tablet assignment, and sub-ticket version; the Version 1
quick-switch action also records that no PIN or password was re-entered.

### Responsible employee finishes accepted work

```mermaid
flowchart TD
    OPEN["W02 shows accepted-work card"] --> SHOW["Show Finish as Marc on the card<br/>No employee picker or quick switch"]
    SHOW --> PRESS["Responsible employee presses named Finish"]
    PRESS --> CHECK{"Marc has an open WorkSession<br/>and is still responsible?"}
    CHECK -->|"No: session closed"| SESSION["Keep ticket accepted<br/>Restore Marc's session or use manager reassignment"]
    CHECK -->|"No: responsibility changed"| CURRENT["Show current responsible employee<br/>Reload authoritative ticket"]
    SESSION --> SHOW
    CURRENT --> OPEN
    CHECK -->|"Yes"| SAVE2{"Completion saved once?"}
    SAVE2 -->|"No"| RETRY["Keep ticket accepted<br/>Reconcile and allow safe retry"]
    RETRY --> OPEN
    SAVE2 -->|"Yes"| COMPLETE["Record completion identity method<br/>Remove from active queue"]
```

The named button provides deliberate Version 1 confirmation but cannot prove who
physically touched the shared tablet. Stronger per-action confirmation may be
added later without changing the responsibility or event-history rules.

## Later administrator time configuration flow

```mermaid
flowchart TD
    SETTINGS["Bar settings opens"] --> EDIT["Enter IANA time zone,<br/>business-day cutoff, and operating hours"]
    EDIT --> VALID{"Configuration valid?"}
    VALID -->|"No"| FIX["Explain affected values<br/>Preserve safe input"]
    FIX --> EDIT
    VALID -->|"Yes"| PREVIEW["Preview local display and<br/>business-day examples"]
    PREVIEW --> CONFIRM{"Confirm?"}
    CONFIRM -->|"No"| EXIT["Keep existing configuration"]
    CONFIRM -->|"Yes"| SAVE["Save and audit configuration"]
    SAVE --> DONE["Use new display/grouping rules<br/>Historical UTC timestamps remain unchanged"]
```

## Later POS employee mapping flow

```mermaid
flowchart TD
    MAP["External employee mappings opens"] --> SELECT["Select source-scoped POS employee reference"]
    SELECT --> DECIDE{"Link to an internal employee?"}
    DECIDE -->|"No"| UNLINKED["Keep source identity unlinked"]
    DECIDE -->|"Yes"| EMPLOYEE["Select internal employee"]
    EMPLOYEE --> VALIDMAP{"Employee and link valid?"}
    VALIDMAP -->|"No"| FIXMAP["Explain conflict<br/>Choose another employee or remain unlinked"]
    FIXMAP --> DECIDE
    VALIDMAP -->|"Yes"| EXPLAIN["Explain that linking creates no account<br/>and rewrites no source history"]
    UNLINKED --> SAVE2["Save link state and history"]
    EXPLAIN --> SAVE2
    SAVE2 --> DONE2["Original POS identifier and name remain visible"]
```

## Page states that must be designed

These are not additional routes. Every applicable page should deliberately support them:

| State | Required behavior |
|---|---|
| Loading | Show structure or progress without implying that no data exists |
| Empty | Explain why there is no content and offer a relevant next action |
| Filtered empty | Preserve filters and offer Clear or Edit filters |
| Validation error | Identify the affected field and preserve safe input |
| Permission denied | Explain the restriction and provide an allowed destination |
| Not found/deleted | Explain that the record is unavailable and return to its list |
| Network unavailable | Preserve safe work, show connectivity state, and offer Retry or fallback |
| Reconnecting/stale | Make it clear that displayed queue information may be outdated |
| Concurrent change before Accept next | Accept nothing, refresh the complete next-work preview, and require a new deliberate tap |
| Worker login or tablet assignment required/expired | Keep the sub-ticket safe, require a valid login and station assignment, and reload the authoritative queue |
| No active station for login | Create no coverage, explain that no station is active, and offer retry or manager assistance |
| Worker account no longer active | Prevent the action, explain the reason, and return to login or the manager recovery path |
| Tablet default temporarily away | Keep the tablet default visible and allow a no-extra-credential Version 1 quick switch for one **Accept next** action |
| Accepted sub-ticket appears on W02 | Display `Finish as [current responsible employee]` on the queue card; do not navigate to W03 or show an employee picker or quick switch |
| Responsible employee's WorkSession is closed at Finish | Keep the ticket accepted and direct the employee to restore the session or a permitted manager to reassign responsibility |
| Non-responsible worker attempts Finish | Block completion and direct the user to the named responsible employee or permitted manager reassignment |
| Unsaved changes | Warn before navigation and offer Stay or Discard |
| Save in progress | Prevent duplicate submissions while preserving visible feedback |
| Save failed | Keep user input and offer Retry or Cancel |
| Session expired | Preserve non-sensitive context and return through sign-in |
| Success | Confirm the outcome and show the logical next page |

## Reusable implementation components, not separate wireframe panels

The current board intentionally has no separate reusable-panels section. These elements should be extracted and reused while implementing the actual pages rather than designed as additional standalone screens:

- management navigation and role-aware menu;
- worker status header showing active tablet station, tablet default worker, proposed actor, coverage, connectivity, and current time;
- Version 1 quick-switch picker limited to employees with an open work session and another active tablet assignment;
- one-action identity banner that states no PIN or password was re-entered and automatically returns to the tablet default;
- worker-login and station-selection control for creating or replacing a tablet assignment;
- explicit warning that changing the tablet assignment does not end the prior employee's bar-level work session;
- visible responsible employee, original accepting employee, reassignment history, and finishing employee labels;
- manager reassignment dialog with a required reason and an active on-shift replacement;
- manager reopen dialog with a required correction reason and no worker Undo path;
- filter bar and saved filter representation;
- order/ticket summary and timeline;
- ticket action confirmation and correction dialog;
- loading, empty, error, permission, offline, and stale-data states;
- unsaved-changes prompt;
- toast/inline confirmation pattern;
- pagination or incremental result loading;
- date/time-zone display;
- data-quality and review-match confidence warning;
- accessible confirmation dialogs and touch-friendly worker controls.
