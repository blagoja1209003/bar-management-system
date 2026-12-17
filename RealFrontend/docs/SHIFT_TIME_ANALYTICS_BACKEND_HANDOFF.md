# Shifts, Time, and Pareto Analytics Backend Handoff

## Status

The frontend currently calls development-only loader functions in
`src/api/analytics.js`. Replace the implementation inside those functions with
authenticated GET requests while preserving the normalized response shapes.

All routes require a valid management session. The backend must obtain the
establishment from the secure session cookie and enforce management permission.

## Shared date query

Every request sends exactly one date form.

Preset example:

```text
?datePreset=last-7-days
```

Custom example:

```text
?fromDate=2026-01-01&toDate=2026-12-31
```

Never send `datePreset` together with `fromDate` and `toDate`. Custom dates are
inclusive business dates in `YYYY-MM-DD` format. The shared helper in
`src/utils/AnalyticsDateRangeFunctions.js` demonstrates normalization and
preset-to-range conversion.

The backend should resolve presets with the establishment's IANA time zone and
`businessDayCutoff`. It may keep the JavaScript helper logic or move suitable
filtering and aggregation into PostgreSQL.

Day-of-week analysis does not accept `today`; use `last-7-days`,
`last-30-days`, or a valid custom range ending before today.

## Shared minimal response

Every response contains only the endpoint-specific graph data, database-driven
filter choices needed by that page, and warnings used by the UI:

```json
{
  "filterOptions": {},
  "dataQuality": {
    "warnings": []
  },
  "rows_or_buckets_or_points_or_items": []
}
```

Do not return `metric`, `metricDefinition`, `period`, `appliedFilters`,
`dataQuality.status`, `sampleSize`, `businessHours`, `periodType`, `month`, or
`availableMonths`.

The backend derives business-hour labels internally from the establishment's
`opensAt` and `closesAt`. The closing hour is exclusive. For example, `16:00`
through `02:00` produces `16:00 ... 01:00`.

Menu-category IDs come from the database. An empty category ID means all
categories. Coffee is one category; Cocktails currently includes alcoholic and
soft drinks.

## 1. Workload heatmap

```text
GET /api/management/analytics/shifts/workload-heatmap
```

Additional query field: optional `categoryId`.

```json
{
  "filterOptions": {
    "menuCategories": [
      { "id": "category-coffee", "name": "Coffee" }
    ]
  },
  "dataQuality": { "warnings": [] },
  "rows": [
    {
      "hourLabel": "20:00",
      "weekdays": [
        { "weekday": "Monday", "averageIncomingUnits": 18.4 }
      ]
    }
  ]
}
```

Use original ordered item quantity, group by business weekday/hour, apply the
optional category filter, and divide totals by matching weekday occurrences.
Use `null` only when the selected period contains no occurrence of that weekday.

## 2. On-shift employees and workload

```text
GET /api/management/analytics/shifts/staffing-workload
```

```json
{
  "filterOptions": {},
  "dataQuality": { "warnings": [] },
  "buckets": [
    {
      "hourLabel": "20:00",
      "averageOnShiftEmployees": 3.8,
      "averageIncomingUnits": 24.1
    }
  ]
}
```

A worker counts as on shift when their WorkSession overlaps the hourly bucket.
Count distinct employees. Workload is incoming item quantity, not ticket count.

## 3. Pile-up analysis

```text
GET /api/management/analytics/shifts/pile-up
```

Additional query field: optional `categoryId`.

```json
{
  "filterOptions": {
    "menuCategories": [
      { "id": "category-coffee", "name": "Coffee" }
    ]
  },
  "dataQuality": { "warnings": [] },
  "points": [
    { "hourLabel": "20:00", "averageWaitingUnits": 5.9 }
  ]
}
```

Count item quantity in unaccepted station tickets. Reconstruct queue state,
weight every state by its duration inside the hour, and average matching hours
over the selected period.

## 4. Day-of-week analysis

```text
GET /api/management/analytics/shifts/day-of-week
```

Additional query fields: `weekday` and optional `categoryId`.

```json
{
  "filterOptions": {
    "menuCategories": [
      { "id": "category-coffee", "name": "Coffee" }
    ],
    "weekdays": [
      { "id": "Monday", "label": "Monday" }
    ]
  },
  "dataQuality": { "warnings": [] },
  "items": [
    { "hourLabel": "20:00", "averageCompletedUnits": 16.8 }
  ]
}
```

Use station-ticket completion time and completed item quantity. Group by
business hour for the chosen weekday and divide by matching weekday occurrences.

## 5. Product Pareto

```text
GET /api/management/analytics/products/pareto
```

Additional query field: `groupBy=item|category`.

```json
{
  "filterOptions": {
    "paretoGroupings": [
      { "id": "item", "label": "Item by item" },
      { "id": "category", "label": "Category by category" }
    ]
  },
  "dataQuality": { "warnings": [] },
  "items": [
    {
      "id": "product-cappuccino",
      "label": "Cappuccino",
      "completedUnits": 1680,
      "cumulativePercentage": 18.4,
      "isOther": false
    }
  ]
}
```

Item mode returns the leading five products and combines the rest into `Other`,
which stays last. Category mode returns every category. The final cumulative
percentage should be 100, allowing for normal rounding.

## Validation and integration boundary

The backend validates management permission, one valid date form, menu-category
IDs, weekday, and Pareto grouping. Invalid authentication returns `401`, missing
permission returns `403`, and invalid filters return `400`.

Only these adapter implementations should need transport changes:

```js
loadShiftWorkloadHeatmap(filters)
loadShiftStaffingWorkload(filters)
loadShiftPileUp(filters)
loadShiftDayOfWeek(filters)
loadProductPareto(filters)
```

Keep the normalized return shapes stable so the pages, sections, and Nivo graph
components do not need backend-specific changes.
