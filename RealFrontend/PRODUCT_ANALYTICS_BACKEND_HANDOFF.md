# Product Analytics Backend Handoff

## Current frontend scope

The Product Analytics section contains five views:

1. Product ranking
2. Sales trends
3. Product / time heatmap
4. Ticket-time deviation
5. Volume versus speed matrix

All five views use aggregated data returned by functions in `src/api/analytics.js`. The chart and page components do not read database records directly.

## Integration boundary

The production change should be concentrated in `src/api/analytics.js`.

Replace the mock Promise inside each exported loader with an authenticated `fetch` request. Keep the function names, accepted filter objects, and resolved response shapes stable. If those shapes remain stable, the backend integration should not require changes to `Products.jsx`, `ProductAnalyticsSections.jsx`, or the Nivo graph components.

The loaders are:

- `loadProductRanking(filters)`
- `loadProductSalesTrends(filters)`
- `loadProductTimeHeatmap(filters)`
- `loadTicketTimeDeviation(filters)`
- `loadVolumeSpeedMatrix(filters)`

For cookie-based authentication, requests must use `credentials: 'include'`. The backend must still authorize management access; the frontend route guard is only a user-interface safeguard.

## Shared filters returned by the backend

Each response includes `filterOptions` so the frontend does not hardcode database records:

- `datePresets`: Today, Last 7 days, Last 30 days
- `menuCategories`: currently Coffee and Cocktails
- `products`: ID, display name, category, and stable chart color
- `topNValues`: allowed Product Ranking limits
- `maximumSelectedProducts`: currently 5
- `minimumEmployeeSampleSize`: currently 5 relevant tickets

All alcoholic drinks and soft drinks currently belong to the Cocktails menu category.

## Metric definitions

### Completed units

Product sales are counted from completed tickets only. The metric is the sum of completed order-line quantities, not merely the number of tickets containing the product.

### Sales-trend buckets

- Today: one data point per hour
- Last 7 days: one data point per day
- Last 30 days: one data point per day

The backend returns already aggregated points for each selected product. At most five products may be requested.

### Product / time heatmap

Each cell is the average completed units for a product per occurrence of a weekday inside the selected period. For example, a 30-day period contains four or five Mondays; the Monday cell is the Monday total divided by that number of Mondays.

### Ticket-time deviation

Preparation time is:

`completedAt - firstAcceptedAt`

The backend returns the overall average and each eligible employee's average for tickets containing the selected product. Employees with fewer than five relevant completed tickets are excluded. A bar is flagged when the employee average is at least the selected absolute number of minutes above the overall average.

Ticket reassignment is not part of this version.

### Volume versus speed matrix

- X-axis: completed product units
- Y-axis: units per preparation minute; higher means faster
- Color: menu category
- Bubble size: gross-margin percentage

For a mixed-product ticket, all ticket units are divided by the ticket preparation duration. That ticket throughput contributes to every product included in the ticket.

Gross-margin percentage is:

`(priceSold - priceMade) / priceSold * 100`

The database therefore needs the price sold and the cost to make the product for the relevant period. If reliable historical values are not available, the frontend bubble-size feature should be removed rather than displaying misleading margins.

## Database information required

The backend aggregations need access to:

- Product/menu-item ID and name
- Menu-category ID and name
- Order-line quantity and product reference
- Ticket completion state and completion timestamp
- First acceptance timestamp
- Responsible employee for the completed work
- Bar time zone and business-day boundary
- Product selling price and cost-to-make, ideally preserved historically

Only successfully completed work should be included. Cancelled or incomplete tickets must not be counted as sales or preparation-time samples.

## Expected response safeguards

Every analytics response should also return:

- `period`, including UTC boundaries and the bar time zone
- `appliedFilters`
- `dataQuality.status`
- `dataQuality.warnings`
- sample-size information where it affects interpretation

The backend must validate date presets, product IDs, category IDs, limits, maximum product selections, threshold ranges, and management authorization. Frontend validation improves usability but is not security.

## Suggested REST routes

These names are suggestions until the API contract defines analytics endpoints:

- `GET /api/analytics/products/ranking`
- `GET /api/analytics/products/sales-trends`
- `GET /api/analytics/products/time-heatmap`
- `GET /api/analytics/products/ticket-time-deviation`
- `GET /api/analytics/products/volume-speed-matrix`

These are historical/aggregated reads, so REST is sufficient. SSE is not required for these five views unless the product later needs continuously updating live analytics.
