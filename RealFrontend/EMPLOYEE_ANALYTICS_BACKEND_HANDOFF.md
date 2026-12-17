# Employee Analytics Backend Handoff

## Current frontend scope

The Employee Analytics section contains five views:

1. Per-employee dashboard
2. Speed versus throughput
3. Inactive station time versus queue pressure
4. Ticket completion-time distribution
5. Product completion-time trend by employee

The frontend currently receives realistic mock responses from `src/api/analytics.js`. Production integration should replace the mock logic inside the five loaders while preserving their parameters and response shapes.

## Integration boundary

The employee loaders are:

- `loadEmployeeDashboard(filters)`
- `loadEmployeeSpeedThroughput(filters)`
- `loadEmployeeInactivityQueue(filters)`
- `loadEmployeeTicketTimeDistribution(filters)`
- `loadEmployeeCompletionTimeTrend(filters)`

Authenticated production requests must use secure cookie-based management authentication. The backend remains responsible for authorization and filter validation.

## Shared filter options

Responses return `filterOptions` containing backend-owned IDs and labels:

- Date presets
- Active employees
- Products
- Maximum of eight employees for the distribution view
- Maximum of five employees for the completion-time trend
- Minimum of five relevant completed tickets for comparisons

The completion-time trend supports only Last 7 Days and Last 30 Days. Other employee views also support Today.

## Metric definitions

### Per-employee dashboard

Tickets are credited to the employee recorded as responsible when the ticket was completed. The dashboard shows:

- Finished ticket count
- Median ticket preparation time
- Three strongest and three weakest products

Product performance compares the employee's median preparation time with the bar-wide median for that same product. A negative relative difference means faster than the bar median; a positive difference means slower. A product is included only when the employee has at least five relevant completed tickets.

Hours worked are intentionally not displayed in this dashboard.

### Speed versus throughput

- X-axis: finished tickets per worked hour
- Y-axis: median ticket preparation time
- One point per employee

Worked hours are used to calculate the rate but are not presented as a dashboard metric.

### Inactivity versus queue pressure

- X-axis: time-weighted average queue length
- Y-axis: percentage of queue-active coverage time spent inactive
- One point per employee and covered station

Inactive time is counted only when:

- The employee is the station's default worker
- At least one ticket is waiting for that station
- The employee has no active ticket

A quick-switch acceptance does not change the station's default worker. Quiet time with an empty queue is not counted as inactivity.

### Ticket-time distribution

Ticket preparation duration is `completedAt - firstAcceptedAt`. The backend returns the qualifying ticket durations for the selected employees, allowing the Nivo box plot to calculate the median, quartiles, whiskers, and unusual values. Employees with fewer than five relevant completed tickets are excluded and named in a data-quality warning.

### Completion-time trend

The user selects one product and up to five employees. Each series contains the employee's daily median ticket preparation time for tickets containing that product.

- Last 7 Days: one daily bucket
- Last 30 Days: one daily bucket
- No qualifying ticket in a bucket: return `null`, producing a visible gap
- Never replace missing data with zero

## Database information required

The backend calculations require:

- Employee ID and display name
- WorkSession start and end timestamps
- Historical station default-worker coverage intervals
- Station-ticket creation, acceptance, cancellation, and completion timestamps
- Employee responsibility at completion
- Product references and quantities on completed ticket lines
- Station routing information
- Bar time zone and business-day cutoff

Queue length must be reconstructed as a time-varying value from ticket events. A time-weighted average is required; averaging occasional snapshots is not equivalent.

## Expected safeguards

Every response should include:

- `period`, with UTC boundaries and bar time zone
- `appliedFilters`
- `filterOptions`
- `dataQuality.status`
- `dataQuality.warnings`
- Sample-size details when records are excluded

The backend must validate employee IDs, product IDs, date presets, selection limits, management authorization, completed-ticket status, and minimum sample sizes.

## Suggested REST routes

These routes are suggestions until the API contract defines employee analytics endpoints:

- `GET /api/analytics/employees/:employeeId/dashboard`
- `GET /api/analytics/employees/speed-throughput`
- `GET /api/analytics/employees/inactivity-queue`
- `GET /api/analytics/employees/ticket-time-distribution`
- `GET /api/analytics/employees/completion-time-trend`

These are historical aggregate reads, so REST is sufficient. SSE is not required.
