'use strict';

/*
 * Direct port of the frontend's ProductAnalyticsFunctions.js. This layer
 * intentionally does filtering/grouping in JS rather than SQL for the same
 * reason the original file states: it's easy to read, test, and compare
 * against known-good outputs. If data volume grows, the heaviest
 * aggregations can move into Postgres later without changing the shape
 * this module returns.
 */


const MILLISECONDS_PER_MINUTE = 60_000;
const MILLISECONDS_PER_DAY = 86_400_000;

const SALES_TREND_YEAR_THRESHOLD = 3286;
const SALES_TREND_QUARTER_THRESHOLD = 1096;
const SALES_TREND_MONTH_THRESHOLD = 253;
const SALES_TREND_WEEK_THRESHOLD = 37;
const SALES_TREND_DAY_THRESHOLD = 2;

const PRODUCT_WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const PRODUCT_SERIES_COLORS = [
  '#34d399', '#a78bfa', '#facc15', '#fb7185',
  '#38bdf8', '#fb923c', '#2dd4bf', '#e879f9',
];

function getRowAnalyticsBucketStart(
  row,
  binSize,
  options,
) {
  const businessDateCoordinate =
    parseDateOnly(row.businessDate);

  /*
   * Za hour ni treba tocniot cas od completedAt,
   * ama datumot sekogas go zemame od businessDate.
   */
  if (binSize === 'hour') {
    const completionCoordinate =
      toBusinessCalendarCoordinate(
        row.completedAt,
        options,
      );

    businessDateCoordinate.setUTCHours(
      completionCoordinate.getUTCHours(),
      0,
      0,
      0,
    );
  }

  return getCoordinateBucketStart(
    businessDateCoordinate,
    binSize,
  ).toISOString();
}

function roundAnalyticsNumber(value, decimalPlaces = 1) {
  const multiplier = 10 ** decimalPlaces;
  return Math.round((Number(value) + Number.EPSILON) * multiplier) / multiplier;
}

function toCompletedQuantity(value) {
  const quantity = Number(value);
  if (!Number.isFinite(quantity) || quantity <= 0) return 0;
  return quantity;
}

function parseDateOnly(dateString) {
  if (typeof dateString !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    throw new Error('Date must use the YYYY-MM-DD format.');
  }
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error('Invalid calendar date.');
  }
  return date;
}

function parseBusinessDayCutoff(businessDayCutoff) {
  if (typeof businessDayCutoff !== 'string' || !/^\d{2}:\d{2}$/.test(businessDayCutoff)) {
    throw new Error('Business-day cutoff must use HH:mm.');
  }
  const [hours, minutes] = businessDayCutoff.split(':').map(Number);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    throw new Error('Invalid business-day cutoff.');
  }
  return hours * 60 + minutes;
}

function validateTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
  } catch {
    throw new Error(`Invalid IANA time zone: ${timeZone}`);
  }
}

function calculateInclusiveDayCount(fromDate, toDate) {
  const start = parseDateOnly(fromDate);
  const end = parseDateOnly(toDate);
  if (end < start) throw new Error('toDate cannot be before fromDate.');
  return Math.floor((end.getTime() - start.getTime()) / MILLISECONDS_PER_DAY) + 1;
}

function getZonedDateTimeParts(timestamp, timeZone) {
  validateTimeZone(timeZone);
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid timestamp: ${timestamp}`);

  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
  const parts = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value);
  }
  return { year: parts.year, month: parts.month, day: parts.day, hour: parts.hour, minute: parts.minute, second: parts.second };
}

function toBusinessCalendarCoordinate(timestamp, { timeZone, businessDayCutoff }) {
  const zonedParts = getZonedDateTimeParts(timestamp, timeZone);
  const cutoffMinutes = parseBusinessDayCutoff(businessDayCutoff);
  const localCalendarTime = Date.UTC(
    zonedParts.year, zonedParts.month - 1, zonedParts.day,
    zonedParts.hour, zonedParts.minute, zonedParts.second,
  );
  return new Date(localCalendarTime - cutoffMinutes * MILLISECONDS_PER_MINUTE);
}

function getCoordinateBucketStart(coordinate, binSize) {
  const bucket = new Date(coordinate.getTime());
  if (binSize === 'hour') {
    bucket.setUTCMinutes(0, 0, 0);
    return bucket;
  }
  bucket.setUTCHours(0, 0, 0, 0);
  if (binSize === 'day') return bucket;
  if (binSize === 'week') {
    const dayOfWeek = bucket.getUTCDay();
    const daysSinceMonday = (dayOfWeek + 6) % 7;
    bucket.setUTCDate(bucket.getUTCDate() - daysSinceMonday);
    return bucket;
  }
  if (binSize === 'month') {
    bucket.setUTCDate(1);
    return bucket;
  }
  if (binSize === 'quarter') {
    const quarterStartMonth = Math.floor(bucket.getUTCMonth() / 3) * 3;
    bucket.setUTCMonth(quarterStartMonth, 1);
    return bucket;
  }
  if (binSize === 'year') {
    bucket.setUTCMonth(0, 1);
    return bucket;
  }
  throw new Error(`Unsupported bin size: ${binSize}`);
}

function incrementBucket(bucket, binSize) {
  const nextBucket = new Date(bucket.getTime());
  if (binSize === 'hour') nextBucket.setUTCHours(nextBucket.getUTCHours() + 1);
  else if (binSize === 'day') nextBucket.setUTCDate(nextBucket.getUTCDate() + 1);
  else if (binSize === 'week') nextBucket.setUTCDate(nextBucket.getUTCDate() + 7);
  else if (binSize === 'month') nextBucket.setUTCMonth(nextBucket.getUTCMonth() + 1);
  else if (binSize === 'quarter') nextBucket.setUTCMonth(nextBucket.getUTCMonth() + 3);
  else if (binSize === 'year') nextBucket.setUTCFullYear(nextBucket.getUTCFullYear() + 1);
  else throw new Error(`Unsupported bin size: ${binSize}`);
  return nextBucket;
}

function getSalesTrendBucketStart(timestamp, binSize, { timeZone, businessDayCutoff }) {
  const coordinate = toBusinessCalendarCoordinate(timestamp, { timeZone, businessDayCutoff });
  return getCoordinateBucketStart(coordinate, binSize).toISOString();
}

function generateSalesTrendBuckets(fromDate, toDate, binSize) {
  const startDate = parseDateOnly(fromDate);
  const endDate = parseDateOnly(toDate);
  if (endDate < startDate) throw new Error('toDate cannot be before fromDate.');

  const periodEnd = new Date(endDate.getTime() + MILLISECONDS_PER_DAY - 1);
  let currentBucket = getCoordinateBucketStart(startDate, binSize);
  const buckets = [];
  while (currentBucket.getTime() <= periodEnd.getTime()) {
    buckets.push(currentBucket.toISOString());
    currentBucket = incrementBucket(currentBucket, binSize);
  }
  return buckets;
}

function normalizeSelectedProduct(product) {
  if (typeof product === 'string') return { productId: product, productName: '' };
  return { productId: product.productId ?? product.id, productName: product.productName ?? product.name };
}

function resolveAnalyticsProducts(rawRows, selectedProducts = []) {
  const productCatalog = new Map();
  for (const row of rawRows) {
    if (row.productId && row.productName && !productCatalog.has(row.productId)) {
      productCatalog.set(row.productId, { productId: row.productId, productName: row.productName });
    }
  }
  if (selectedProducts.length === 0) return Array.from(productCatalog.values());

  return selectedProducts
    .map(normalizeSelectedProduct)
    .map((product) => {
      const catalogProduct = productCatalog.get(product.productId);
      return {
        productId: product.productId,
        productName: product.productName || catalogProduct?.productName || product.productId,
      };
    })
    .filter((product) => Boolean(product.productId));
}

function calculateTicketDurationMinutes(preparationStartedAt, completedAt) {
  if (!preparationStartedAt || !completedAt) return null;
  const startedAtMs = new Date(preparationStartedAt).getTime();
  const completedAtMs = new Date(completedAt).getTime();
  if (Number.isNaN(startedAtMs) || Number.isNaN(completedAtMs)) return null;
  const durationMs = completedAtMs - startedAtMs;
  if (durationMs <= 0) return null;
  return durationMs / MILLISECONDS_PER_MINUTE;
}

function getAnalyticsBusinessDayBuckets(fromDate, toDate) {
  return generateSalesTrendBuckets(fromDate, toDate, 'day');
}

function getRowBusinessDayBucket(row, options) {
  return getRowAnalyticsBucketStart(
    row,
    'day',
    options,
  );
}
function filterRowsByBusinessPeriod(
  rawRows,
  options,
) {
  const validBuckets = new Set(
    getAnalyticsBusinessDayBuckets(
      options.fromDate,
      options.toDate,
    ),
  );

  return rawRows.filter((row) => {
    if (!row.businessDate) {
      return false;
    }

    return validBuckets.has(
      getRowBusinessDayBucket(
        row,
        options,
      ),
    );
  });
}

function toProductRankingItems(products, topN) {
  const parsedTopN = Number(topN);
  const safeTopN = Number.isInteger(parsedTopN) && parsedTopN > 0 ? parsedTopN : products.length;

  return products
    .map((product) => ({
      productName: product.productName ?? product.name,
      completedUnits: toCompletedQuantity(product.completedUnits),
    }))
    .sort((a, b) => (b.completedUnits !== a.completedUnits ? b.completedUnits - a.completedUnits : a.productName.localeCompare(b.productName)))
    .slice(0, safeTopN);
}

function buildProductRankingItems(rawRows, { fromDate, toDate, timeZone, businessDayCutoff, categoryId = '', topN = 10, catalogProducts = [] }) {
  const periodRows = filterRowsByBusinessPeriod(rawRows, { fromDate, toDate, timeZone, businessDayCutoff });
  const products = new Map();

  // Seed every active catalog product first (0 units) so a product with
  // no sales in the period still appears, per product requirement:
  // "listing of items should always be all of them."
  for (const product of catalogProducts) {
    if (categoryId && product.categoryId !== categoryId) continue;
    products.set(product.id, { productId: product.id, productName: product.name, completedUnits: 0 });
  }

  for (const row of periodRows) {
    if (categoryId && row.categoryId !== categoryId) continue;
    if (!products.has(row.productId)) {
      products.set(row.productId, { productId: row.productId, productName: row.productName, completedUnits: 0 });
    }
    products.get(row.productId).completedUnits += toCompletedQuantity(row.quantity);
  }

  return { items: toProductRankingItems(Array.from(products.values()), topN) };

}

function determineSalesTrendBinSize(fromDate, toDate) {
  const dayCount = calculateInclusiveDayCount(fromDate, toDate);
  if (dayCount >= SALES_TREND_YEAR_THRESHOLD) return 'year';
  if (dayCount >= SALES_TREND_QUARTER_THRESHOLD) return 'quarter';
  if (dayCount >= SALES_TREND_MONTH_THRESHOLD) return 'month';
  if (dayCount >= SALES_TREND_WEEK_THRESHOLD) return 'week';
  if (dayCount >= SALES_TREND_DAY_THRESHOLD) return 'day';
  return 'hour';
}

function aggregateSalesTrendRows(rows, binSize, { timeZone, businessDayCutoff }) {
  const totalsByProductAndBucket = new Map();
  for (const row of rows) {
    const completedUnits = toCompletedQuantity(row.quantity ?? row.completedUnits);
    if (!row.productId || !row.productName || completedUnits === 0) continue;

    const bucketStart = getRowAnalyticsBucketStart(row, binSize, { timeZone, businessDayCutoff });
    const key = `${row.productId}|${bucketStart}`;
    if (!totalsByProductAndBucket.has(key)) {
      totalsByProductAndBucket.set(key, { productId: row.productId, productName: row.productName, bucketStart, completedUnits: 0 });
    }
    totalsByProductAndBucket.get(key).completedUnits += completedUnits;
  }
  return Array.from(totalsByProductAndBucket.values());
}

function groupSalesTrendRowsByProduct(rows, selectedProducts = []) {
  const products = new Map();
  for (const product of selectedProducts) {
    const p = normalizeSelectedProduct(product);
    products.set(p.productId, { productId: p.productId, productName: p.productName, points: [] });
  }
  for (const row of rows) {
    if (!products.has(row.productId)) {
      products.set(row.productId, { productId: row.productId, productName: row.productName, points: [] });
    }
    products.get(row.productId).points.push({ bucketStart: row.bucketStart, completedUnits: row.completedUnits });
  }
  return Array.from(products.values());
}

function sortSalesTrendPoints(productSeries) {
  return productSeries.map((product) => ({
    ...product,
    points: [...product.points].sort((a, b) => new Date(a.bucketStart).getTime() - new Date(b.bucketStart).getTime()),
  }));
}

function fillMissingSalesTrendBuckets(productSeries, expectedBuckets) {
  return productSeries.map((product) => {
    const pointsByBucket = new Map(product.points.map((point) => [point.bucketStart, point.completedUnits]));
    return {
      ...product,
      points: expectedBuckets.map((bucketStart) => ({ bucketStart, completedUnits: pointsByBucket.get(bucketStart) ?? 0 })),
    };
  });
}

function formatSalesTrendBucketLabel(bucketStart, binSize, businessDayCutoff) {
  const bucket = new Date(bucketStart);
  if (binSize === 'hour') {
    const cutoffMinutes = parseBusinessDayCutoff(businessDayCutoff);
    const displayedHour = new Date(bucket.getTime() + cutoffMinutes * MILLISECONDS_PER_MINUTE);
    return `${String(displayedHour.getUTCHours()).padStart(2, '0')}:00`;
  }
  if (binSize === 'day') {
    return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(bucket);
  }
  if (binSize === 'week') {
    const dateLabel = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(bucket);
    return `Week of ${dateLabel}`;
  }
  if (binSize === 'month') {
    return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'short', year: 'numeric' }).format(bucket);
  }
  if (binSize === 'quarter') {
    const quarter = Math.floor(bucket.getUTCMonth() / 3) + 1;
    return `Q${quarter} ${bucket.getUTCFullYear()}`;
  }
  return String(bucket.getUTCFullYear());
}

function toProductSalesTrendSeries(productSeries, { binSize, businessDayCutoff }) {
  return productSeries.map((product, productIndex) => ({
    productName: product.productName,
    color: PRODUCT_SERIES_COLORS[productIndex % PRODUCT_SERIES_COLORS.length],
    points: product.points.map((point) => ({
      bucketLabel: formatSalesTrendBucketLabel(point.bucketStart, binSize, businessDayCutoff),
      completedUnits: point.completedUnits,
    })),
  }));
}

function buildProductSalesTrendSeries(rawRows, { fromDate, toDate, timeZone, businessDayCutoff, selectedProducts = [] }) {
  const binSize = determineSalesTrendBinSize(fromDate, toDate);
  const expectedBuckets = generateSalesTrendBuckets(fromDate, toDate, binSize);
  const expectedBucketSet = new Set(expectedBuckets);
  const products = resolveAnalyticsProducts(rawRows, selectedProducts);
  const selectedProductIds = new Set(products.map((p) => p.productId));
  const relevantRows = rawRows.filter((row) => selectedProductIds.has(row.productId));
  const aggregatedRows = aggregateSalesTrendRows(relevantRows, binSize, { timeZone, businessDayCutoff }).filter((row) => expectedBucketSet.has(row.bucketStart));
  const groupedRows = groupSalesTrendRowsByProduct(aggregatedRows, products);
  const filledSeries = fillMissingSalesTrendBuckets(groupedRows, expectedBuckets);
  const sortedSeries = sortSalesTrendPoints(filledSeries);

  return { series: toProductSalesTrendSeries(sortedSeries, { binSize, businessDayCutoff }) };
}

function getMondayFirstWeekdayIndex(businessDayBucket) {
  const javascriptDay = new Date(businessDayBucket).getUTCDay();
  return (javascriptDay + 6) % 7;
}

function buildProductTimeHeatmapRows(rawRows, { fromDate, toDate, timeZone, businessDayCutoff, selectedProducts = [] }) {
  const periodRows = filterRowsByBusinessPeriod(rawRows, { fromDate, toDate, timeZone, businessDayCutoff });
  const products = resolveAnalyticsProducts(rawRows, selectedProducts);
  const businessDayBuckets = getAnalyticsBusinessDayBuckets(fromDate, toDate);
  const weekdayOccurrences = Array(7).fill(0);

  for (const bucket of businessDayBuckets) {
    weekdayOccurrences[getMondayFirstWeekdayIndex(bucket)] += 1;
  }

  const productTotals = new Map();
  for (const product of products) productTotals.set(product.productId, new Map());

  for (const row of periodRows) {
    const productDayTotals = productTotals.get(row.productId);
    if (!productDayTotals) continue;
    const businessDayBucket = getRowBusinessDayBucket(row, { timeZone, businessDayCutoff });
    const currentUnits = productDayTotals.get(businessDayBucket) ?? 0;
    productDayTotals.set(businessDayBucket, currentUnits + toCompletedQuantity(row.quantity));
  }

  const rows = products.map((product) => {
    const productDayTotals = productTotals.get(product.productId);
    const weekdayTotals = Array(7).fill(0);
    for (const bucket of businessDayBuckets) {
      weekdayTotals[getMondayFirstWeekdayIndex(bucket)] += productDayTotals.get(bucket) ?? 0;
    }
    return {
      productName: product.productName,
      days: PRODUCT_WEEKDAYS.map((weekday, weekdayIndex) => {
        const occurrences = weekdayOccurrences[weekdayIndex];
        return {
          weekday,
          averageCompletedUnits: occurrences === 0 ? null : roundAnalyticsNumber(weekdayTotals[weekdayIndex] / occurrences, 1),
        };
      }),
    };
  });

  return { rows };
}

function buildTicketTimeDeviationResponse(rawRows, { fromDate, toDate, timeZone, businessDayCutoff, selectedProduct, minimumTicketCount = 5 }) {
  const [product] = resolveAnalyticsProducts(rawRows, [selectedProduct]);
  if (!product) throw new Error('A valid product must be selected.');

  const periodRows = filterRowsByBusinessPeriod(rawRows, { fromDate, toDate, timeZone, businessDayCutoff });
  const relevantTickets = new Map();

  for (const row of periodRows) {
    if (row.productId !== product.productId) continue;
    if (relevantTickets.has(row.ticketId)) continue;

    const durationMinutes = calculateTicketDurationMinutes(row.preparationStartedAt, row.completedAt);
    if (durationMinutes === null) continue;

    relevantTickets.set(row.ticketId, {
      employeeId: row.employeeId,
      employeeName: row.employeeName ?? 'Unknown employee',
      durationMinutes,
    });
  }

  const tickets = Array.from(relevantTickets.values());
  const totalDuration = tickets.reduce((total, t) => total + t.durationMinutes, 0);
  const overallAverageMinutes = tickets.length === 0 ? 0 : roundAnalyticsNumber(totalDuration / tickets.length, 1);
  const employees = new Map();

  for (const ticket of tickets) {
    const employeeKey = ticket.employeeId ?? ticket.employeeName;
    if (!employees.has(employeeKey)) {
      employees.set(employeeKey, { employeeName: ticket.employeeName, totalDurationMinutes: 0, relevantTicketCount: 0 });
    }
    const employee = employees.get(employeeKey);
    employee.totalDurationMinutes += ticket.durationMinutes;
    employee.relevantTicketCount += 1;
  }

  const items = Array.from(employees.values())
    .filter((e) => e.relevantTicketCount >= minimumTicketCount)
    .map((e) => ({
      employeeName: e.employeeName,
      averageMinutes: roundAnalyticsNumber(e.totalDurationMinutes / e.relevantTicketCount, 1),
      relevantTicketCount: e.relevantTicketCount,
    }))
    .sort((a, b) => (a.averageMinutes !== b.averageMinutes ? a.averageMinutes - b.averageMinutes : a.employeeName.localeCompare(b.employeeName)));

  return { product: { name: product.productName }, overallAverageMinutes, items };
}

function buildVolumeSpeedMatrixSeries(rawRows, { fromDate, toDate, timeZone, businessDayCutoff, catalogProducts = [] }) {
  const periodRows = filterRowsByBusinessPeriod(rawRows, { fromDate, toDate, timeZone, businessDayCutoff });
  const ticketProductGroups = new Map();

  for (const row of periodRows) {
    const quantity = toCompletedQuantity(row.quantity);
    const durationMinutes = calculateTicketDurationMinutes(row.preparationStartedAt, row.completedAt);
    if (quantity === 0 || durationMinutes === null) continue;

    const key = `${row.ticketId}|${row.productId}`;
    if (!ticketProductGroups.has(key)) {
      ticketProductGroups.set(key, {
        productId: row.productId, productName: row.productName,
        categoryId: row.categoryId, categoryName: row.categoryName,
        completedUnits: 0, durationMinutes, revenue: 0, cost: 0,
      });
    }
    const group = ticketProductGroups.get(key);
    group.completedUnits += quantity;

    const priceSold = Number(row.priceSold);
    const priceMade = Number(row.priceMade);
    if (Number.isFinite(priceSold)) group.revenue += priceSold * quantity;
    if (Number.isFinite(priceMade)) group.cost += priceMade * quantity;
  }

  const products = new Map();
  for (const tp of ticketProductGroups.values()) {
    if (!products.has(tp.productId)) {
      products.set(tp.productId, {
        productName: tp.productName, categoryId: tp.categoryId, categoryName: tp.categoryName,
        completedUnits: 0, totalRelevantMinutes: 0, revenue: 0, cost: 0,
      });
    }
    const product = products.get(tp.productId);
    product.completedUnits += tp.completedUnits;
    product.totalRelevantMinutes += tp.durationMinutes;
    product.revenue += tp.revenue;
    product.cost += tp.cost;
  }
  for (const catalogProduct of catalogProducts) {
    if (!products.has(catalogProduct.id)) {
      products.set(catalogProduct.id, {
        productName: catalogProduct.name, categoryId: catalogProduct.categoryId, categoryName: catalogProduct.categoryName,
        completedUnits: 0, totalRelevantMinutes: 0, revenue: 0, cost: 0,
      });
    }
  }

  const categories = new Map();
  let anyPriceDataFound = false;

  for (const product of products.values()) {
    const categoryKey = product.categoryId ?? product.categoryName ?? 'unknown-category';
    if (!categories.has(categoryKey)) {
      categories.set(categoryKey, { categoryName: product.categoryName ?? 'Unknown category', products: [] });
    }

    const unitsPerMinute = product.totalRelevantMinutes === 0 ? 0 : product.completedUnits / product.totalRelevantMinutes;
    if (product.revenue > 0) anyPriceDataFound = true;

    categories.get(categoryKey).products.push({
      productName: product.productName,
      completedUnits: roundAnalyticsNumber(product.completedUnits, 0),
      unitsPerMinute: roundAnalyticsNumber(unitsPerMinute, 2),
    });
  }

  const series = Array.from(categories.values())
    .map((category) => ({
      ...category,
      products: category.products
        .map((p) => ({ ...p, grossMarginPercentage: PLACEHOLDER_GROSS_MARGIN_PERCENTAGE }))
        .sort((a, b) => (b.completedUnits !== a.completedUnits ? b.completedUnits - a.completedUnits : a.productName.localeCompare(b.productName))),
    }))
    .sort((a, b) => a.categoryName.localeCompare(b.categoryName));

  return { series, priceDataAvailable: anyPriceDataFound };
}

// Real per-item pricing isn't populated by anything yet (see the
// establishment/menu-item pricing note in the management PDF) — a
// constant stand-in until POS pricing data exists, per that PDF's own
// instruction ("grossMarginPercentage=0.63 looks pretty good").
const PLACEHOLDER_GROSS_MARGIN_PERCENTAGE = 63;

function buildProductParetoItems(rawRows, { fromDate, toDate, timeZone, businessDayCutoff, groupBy = 'item', leadingItemCount = 5 }) {
  if (!['item', 'category'].includes(groupBy)) throw new Error('Pareto groupBy must be item or category.');

  const periodRows = filterRowsByBusinessPeriod(rawRows, { fromDate, toDate, timeZone, businessDayCutoff });
  const groups = new Map();

  for (const row of periodRows) {
    const quantity = toCompletedQuantity(row.quantity);
    if (quantity === 0) continue;

    const id = groupBy === 'category' ? row.categoryId : row.productId;
    const label = groupBy === 'category' ? row.categoryName : row.productName;
    if (!id || !label) continue;

    if (!groups.has(id)) groups.set(id, { id, label, completedUnits: 0, isOther: false });
    groups.get(id).completedUnits += quantity;
  }

  const rankedItems = Array.from(groups.values()).sort((a, b) => (a.completedUnits !== b.completedUnits ? b.completedUnits - a.completedUnits : a.label.localeCompare(b.label)));

  let displayedItems;
  if (groupBy === 'category') {
    displayedItems = rankedItems;
  } else {
    const leadingItems = rankedItems.slice(0, leadingItemCount);
    const otherCompletedUnits = rankedItems.slice(leadingItemCount).reduce((total, item) => total + item.completedUnits, 0);
    displayedItems = [
      ...leadingItems,
      ...(otherCompletedUnits > 0 ? [{ id: 'other-products', label: 'Other', completedUnits: otherCompletedUnits, isOther: true }] : []),
    ];
  }

  const totalCompletedUnits = displayedItems.reduce((total, item) => total + item.completedUnits, 0);
  let runningCompletedUnits = 0;

  const items = displayedItems.map((item) => {
    runningCompletedUnits += item.completedUnits;
    return {
      ...item,
      completedUnits: roundAnalyticsNumber(item.completedUnits, 0),
      cumulativePercentage: totalCompletedUnits === 0 ? 0 : roundAnalyticsNumber((runningCompletedUnits / totalCompletedUnits) * 100, 1),
    };
  });

  return { items };
}

module.exports = {
  calculateInclusiveDayCount,
  buildProductRankingItems,
  determineSalesTrendBinSize,
  buildProductSalesTrendSeries,
  buildProductTimeHeatmapRows,
  buildTicketTimeDeviationResponse,
  buildVolumeSpeedMatrixSeries,
  buildProductParetoItems,
  resolveAnalyticsProducts,
  generateSalesTrendBuckets,
  getSalesTrendBucketStart,
  formatSalesTrendBucketLabel,
  parseBusinessDayCutoff,
  getRowAnalyticsBucketStart,
  PLACEHOLDER_GROSS_MARGIN_PERCENTAGE,
};
