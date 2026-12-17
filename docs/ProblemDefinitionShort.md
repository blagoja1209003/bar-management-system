# Problem Definition

## Problem Summary

A bar owner lacks a reliable view of what happens between an order being entered in the existing point-of-sale (POS) system and the drinks being prepared. The business needs to know when work arrived, where it was routed, who accepted and completed it, how long each stage took, and how guests evaluated the experience. Without a consistent event history, delays and bottlenecks are hard to identify and employee comparisons may be misleading.

## People

- **Bartenders and baristas** receive, accept, prepare, and finish station work on shared tablets.
- **Servers or POS operators** enter the original order and may not be the people who prepare it.
- **Owners, managers, and analysts** monitor operations, investigate delays, view trends, and receive reports.
- **Guests** optionally submit feedback through a table QR code.
- **Administrators and managers** use the shared management hub. Live monitoring is read-only, while permitted managers may reassign or reopen a ticket from its timeline. A broad configuration panel for integrations, devices, mappings, audit, and settings is later frontend work; controlled procedures cover pilot setup until then.

## Current Process

Orders are entered in the bar's existing POS and staff prepare them using the bar's current communication process. The POS may record order creation and the server, but there is no confirmed, consistent record of when each preparation station received the work, who accepted it, when preparation actually finished, or why delays occurred. Guest feedback is separate and is not reliably connected to the relevant visit or order.

## Pain Points

- Limited visibility between POS entry and preparation completion.
- Coffee and other drinks must reach different stations, including mixed orders.
- Shared tablets make accurate employee attribution difficult.
- POS updates, cancellations, duplicate events, handoffs, and outages can create incorrect data.
- Time-only review matching can associate feedback with the wrong order.
- Average speed or simple employee rankings ignore item complexity, station load, collaboration, and data quality.
- Owners lack consistent historical analysis and scheduled summaries.

## Environment

The process happens during live bar service, often under time pressure, noise, poor lighting, and peak order bursts. Employees use shared station tablets; managers and analysts use a desktop analytics interface; guests use phones after scanning table QR codes. The broad administrator configuration interface is later work. The product must integrate with the existing POS and continue to behave predictably during delayed events, unstable networks, disconnected tablets, and service changes.

## Desired Outcome

Create a trustworthy operational record from POS order creation through station routing, employee acceptance, and preparation completion. W02 should show the complete next-sub-ticket preview, accept it with one tap, keep accepted work visible, and provide **Finish as [employee]** without navigating to W03 or offering worker Undo. Authorized users should get read-only live and historical insight; permitted managers can reassign or reopen from a ticket timeline. The outcome should improve service without creating unfair employee conclusions.


## Known Facts and Evidence

- The product will supplement an existing POS rather than replace it.
- POS orders are expected to provide order time and the person who entered them.
- Coffee and other beverages initially route to different station types. After username-plus-PIN/password login, a worker may select any active station for the registered tablet.
- Every active worker may work every active station in Version 1; the authenticated worker becomes that tablet's default worker.
- An employee with one open bar-level work session is on shift and may hold only one active default tablet/station assignment.
- Every employee has one login identity stored directly on `EMPLOYEE`, with a unique username, and may have multiple roles through `EMPLOYEE_ROLE`. Workers use a securely hashed PIN or password; management-role employees additionally require a unique email and strong password.
- The first administrator is securely bootstrapped once; later management users are invited and recover access through email.
- Employees accept whole station sub-tickets exclusively. The accepting employee normally finishes; a different employee requires an audited administrator reassignment.
- Version 1 uses a deterministic station queue: the oldest `station_available_at` comes first, with the sub-ticket identifier as the tie-breaker. Workers cannot select or skip arbitrary new work during normal acceptance.
- The queue shows the next sub-ticket's complete preparation instructions inline. The worker taps **Accept next as [employee]**; the backend atomically confirms that the displayed sub-ticket is still first. If it changed, nothing is accepted and the refreshed preview requires a new tap.
- Version 1 quick switch may select an active worker already logged in on another tablet without re-entering their PIN or password for one acceptance action. It does not change coverage or count as working two stations.
- For accepted work, W02 keeps an accepted-work card visible and displays **Finish as [responsible employee]**. W03, the Finish-time employee picker, a second quick switch, and worker Undo are removed. The backend allows completion only while that employee has an open WorkSession and remains responsible.
- Pressing the named Finish control is deliberate Version 1 identity confirmation, not physical proof of who touched the shared tablet. A permitted manager reopens mistakes with a reason; the original completion remains in history.
- Employees must accept and finish work with employee, identity method, tablet, station, and authoritative time recorded.
- `ORDER_LINE` stores current logical line state. Append-only `INPUT_EVENT` raw payloads preserve received source evidence, and material changes create workflow events; a separate normalized order-line revision table is deferred unless later POS requirements justify it.
- Provider connections and external POS employee mappings are added after POS information arrives; those identities remain separate from authenticated accounts.
- The product needs worker mode and an owner/analyst management mode. Live monitoring is read-only; manager reassignment and reopen are current timeline actions, while the broad configuration panel is later frontend work.
- Table QR review collection is a Should Have module after the core worker workflow.
- The selected stack is PostgreSQL, Node.js, Prisma, versioned REST APIs for commands and request/response data, Server-Sent Events (SSE) for live server-to-client updates, and React.
- Scheduled reports are a Should Have module after the core workflow; modularity, security, testing, and easy debugging are required from the start.
- AI, face recognition, camera drink counting, and AI-generated evaluations are future possibilities, not initial scope.

## Assumptions

- The POS exposes timely APIs or webhooks and permits the required data use.
- Orders can be split into at most one active station sub-ticket per destination station and later recombined for parent-order preparation status.
- Tablets can run a modern web application and normally have network access.
- "Finish" initially means preparation finished, not delivered or paid.
- Reviews can remain anonymous and unmatched when evidence is weak.
- Each bar uses its own PostgreSQL database and one establishment record; the schema, migrations, and application code are reused for later bars.
- Authoritative times are stored in UTC; display and business-day calculations use the establishment's IANA time zone and configurable cutoff.
- A background job queue and a modular Node.js backend are suitable implementation choices.

## Open Questions

- Which POS vendor, API features, rate limits, data fields, and commercial permissions apply?
- How are mixed orders, modifiers, voids, cancellations, additions, transfers, split checks, and reopened orders represented?
- What should happen when a tablet, internet connection, POS integration, or backend is unavailable?
- Is preparation completion enough, or must pickup and table delivery also be tracked?
- Can reviews use a visit- or receipt-specific token? If not, what time window and match confidence are acceptable?
- Which metrics and targets matter, and how will volume, complexity, exceptions, and collaboration make employee analysis fair?
- What report recipients, schedules, formats, retention periods, and delivery provider are required?
- Which privacy, labor-monitoring, biometric, and data-residency rules apply in each operating country?
- What measured outcomes will define a successful pilot?
