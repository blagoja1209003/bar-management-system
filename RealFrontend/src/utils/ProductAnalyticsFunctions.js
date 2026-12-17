/*
============================================================
FUNKCII ZA ANALITIKA NA PROIZVODI
============================================================

Ovde za sega gi zemame redovite dobieni od bazata i vo JavaScript
gi filtrirame, grupirame i pretvarame vo podatoci sto grafikonite
mozat direktno da gi koristat.

Ova ni e korisno za prvata verzija bidejki logikata lesno se cita,
testira i sporeduva so ocekuvani rezultati. Ako kolicinata na podatoci
porasne, najteskite filtriranja, SUM i GROUP BY presmetki verojatno ke
bide podobro da se izvrshuvaat vo PostgreSQL, a ovie funkcii da ostanat
kako jasen zavrsen sloj za proverka i formatiranje na rezultatot.

KAKVI PODATOCI VLEGUVAAT VO FUNKCIITE?

`rawRows` e lista od redovi. Eden red pretstavuva eden zavrsen proizvod
na eden station ticket. Ako tiketot sodrzi Espresso i Mojito, query-to
vrakja dva reda so isto ticketId, no so razlicno productId.

Primer za eden celosen raw row:
{
  lineId: 'line-1',                  // stabilen ID na linijata
  ticketId: 'ticket-101',            // na koj station ticket pripagja
  productId: 'product-espresso',     // stabilen ID, se koristi za grupiranje
  productName: 'Espresso',           // ime sto se prikazuva na grafikon
  categoryId: 'category-coffee',     // stabilen ID na menu kategorija
  categoryName: 'Coffee',            // ime na kategorijata
  employeeId: 'employee-peter',      // koj bil odgovoren za tiketot
  employeeName: 'Peter',             // ime za prikaz
  quantity: 2,                       // kolku edinici od proizvodot se zavrseni
  priceSold: 3.5,                    // prodazna cena po edinica, ako ja imame
  priceMade: 1.1,                    // trosok po edinica, ako go imame
  stationAvailableAt: '2026-08-03T18:00:00.000Z',
  completedAt: '2026-08-03T18:05:00.000Z'
}

Ne sekoj grafikon gi koristi site polinja. Rankingot koristi product,
category, quantity i completedAt. Ticket-time i speed grafikonite gi
koristat i ticketId, employee i dvata timestamp-a. Marginata gi koristi
priceSold i priceMade.

Zaednickite `options` za period izgledaat vaka:
{
  fromDate: '2026-08-01',            // prv biznis den, vklucen vo periodot
  toDate: '2026-08-07',              // posleden biznis den, isto vklucen
  timeZone: 'Europe/Skopje',         // vremenska zona na barot
  businessDayCutoff: '04:00'         // pred 04:00 se broi vo prethodniot den
}

Datumite vo options se YYYY-MM-DD. Timestamp-ovite vo redovite se UTC ISO
tekstovi. Dopolnitelnite options za sekoj grafikon se napisani direktno
nad negovata glavna build funkcija.
*/

const MILLISECONDS_PER_MINUTE = 60_000;
const MILLISECONDS_PER_DAY = 86_400_000;

const SALES_TREND_YEAR_THRESHOLD = 3286;
const SALES_TREND_QUARTER_THRESHOLD = 1096;
const SALES_TREND_MONTH_THRESHOLD = 253;
const SALES_TREND_WEEK_THRESHOLD = 37;
const SALES_TREND_DAY_THRESHOLD = 2;

const PRODUCT_WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const PRODUCT_SERIES_COLORS = [
  '#34d399',
  '#a78bfa',
  '#facc15',
  '#fb7185',
  '#38bdf8',
  '#fb923c',
  '#2dd4bf',
  '#e879f9',
];

/* Ja zaokruzuva brojkata za vo odgovorot da nemame dolgi decimali. */
function roundAnalyticsNumber(value, decimalPlaces = 1) {
  const multiplier = 10 ** decimalPlaces;

  return (
    Math.round(
      (Number(value) + Number.EPSILON) * multiplier,
    ) / multiplier
  );
}

/*
Ja pretvora dobienata kolicina vo bezbeden pozitiven broj.
Ako vrednosta e nevalidna, nula ili negativna, vrakjame 0.
*/
function toCompletedQuantity(value) {
  const quantity = Number(value);

  if (!Number.isFinite(quantity) || quantity <= 0) {
    return 0;
  }

  return quantity;
}

/*
Proveruva dali datumot e vistinski YYYY-MM-DD datum i go pretvora
vo Date objekt postaven na UTC polnokj.
*/
function parseDateOnly(dateString) {
  if (
    typeof dateString !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dateString)
  ) {
    throw new Error('Date must use the YYYY-MM-DD format.');
  }

  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error('Invalid calendar date.');
  }

  return date;
}

/*
Go proveruva cutoff vremeto i go pretvora od tekst kako 04:30
vo vkupen broj minuti.
*/
function parseBusinessDayCutoff(businessDayCutoff) {
  if (
    typeof businessDayCutoff !== 'string' ||
    !/^\d{2}:\d{2}$/.test(businessDayCutoff)
  ) {
    throw new Error('Business-day cutoff must use HH:mm.');
  }

  const [hours, minutes] = businessDayCutoff.split(':').map(Number);

  if (
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    throw new Error('Invalid business-day cutoff.');
  }

  return hours * 60 + minutes;
}

/*
Pravi mala proverka dali dobienata IANA vremenska zona navistina
postoi, na primer Europe/Skopje.
*/
function validateTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
  } catch {
    throw new Error(`Invalid IANA time zone: ${timeZone}`);
  }
}

/*
Broi kolku kalendarski denovi ima vo periodot, vklucuvajki gi i
prviot i posledniot den.
*/
export function calculateInclusiveDayCount(fromDate, toDate) {
  const start = parseDateOnly(fromDate);
  const end = parseDateOnly(toDate);

  if (end < start) {
    throw new Error('toDate cannot be before fromDate.');
  }

  return (
    Math.floor(
      (end.getTime() - start.getTime()) / MILLISECONDS_PER_DAY,
    ) + 1
  );
}

/*
Go zema vistinskiot UTC moment i gi vadi lokalnite delovi na datumot
i casot vo vremenskata zona na barot.
*/
function getZonedDateTimeParts(timestamp, timeZone) {
  validateTimeZone(timeZone);

  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid timestamp: ${timestamp}`);
  }

  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  const parts = {};

  for (const part of formatter.formatToParts(date)) {
    if (part.type !== 'literal') {
      parts[part.type] = Number(part.value);
    }
  }

  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    second: parts.second,
  };
}

/*
Go pomestuva lokalnoto vreme nanazad za cutoff minutite. Taka obicen
polnokjen kalendar mozeme da go koristime kako biznis kalendar na barot.
Ovoj Date objekt e samo presmetkovna koordinata, ne vistinski timestamp.
*/
function toBusinessCalendarCoordinate(
  timestamp,
  { timeZone, businessDayCutoff },
) {
  const zonedParts = getZonedDateTimeParts(timestamp, timeZone);
  const cutoffMinutes = parseBusinessDayCutoff(businessDayCutoff);

  const localCalendarTime = Date.UTC(
    zonedParts.year,
    zonedParts.month - 1,
    zonedParts.day,
    zonedParts.hour,
    zonedParts.minute,
    zonedParts.second,
  );

  return new Date(
    localCalendarTime - cutoffMinutes * MILLISECONDS_PER_MINUTE,
  );
}

/*
Od edna biznis-kalendarska koordinata go naogja pocetokot na nejziniot
cas, den, nedela, mesec, kvartal ili godina.
*/
function getCoordinateBucketStart(coordinate, binSize) {
  const bucket = new Date(coordinate.getTime());

  if (binSize === 'hour') {
    bucket.setUTCMinutes(0, 0, 0);
    return bucket;
  }

  bucket.setUTCHours(0, 0, 0, 0);

  if (binSize === 'day') {
    return bucket;
  }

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

/*
Od eden bucket se pomestuva tocno do sledniot bucket od isti tip.
Ova ni treba koga ja gradime celata vremenska linija na grafikonot.
*/
function incrementBucket(bucket, binSize) {
  const nextBucket = new Date(bucket.getTime());

  if (binSize === 'hour') {
    nextBucket.setUTCHours(nextBucket.getUTCHours() + 1);
  } else if (binSize === 'day') {
    nextBucket.setUTCDate(nextBucket.getUTCDate() + 1);
  } else if (binSize === 'week') {
    nextBucket.setUTCDate(nextBucket.getUTCDate() + 7);
  } else if (binSize === 'month') {
    nextBucket.setUTCMonth(nextBucket.getUTCMonth() + 1);
  } else if (binSize === 'quarter') {
    nextBucket.setUTCMonth(nextBucket.getUTCMonth() + 3);
  } else if (binSize === 'year') {
    nextBucket.setUTCFullYear(nextBucket.getUTCFullYear() + 1);
  } else {
    throw new Error(`Unsupported bin size: ${binSize}`);
  }

  return nextBucket;
}

/*
Za eden vistinski timestamp go naogja pocetokot na negoviot biznis
bucket i go vrakja kako stabilen ISO kluc za Map i grupiranje.
*/
export function getSalesTrendBucketStart(
  timestamp,
  binSize,
  { timeZone, businessDayCutoff },
) {
  const coordinate = toBusinessCalendarCoordinate(timestamp, {
    timeZone,
    businessDayCutoff,
  });

  return getCoordinateBucketStart(coordinate, binSize).toISOString();
}

/*
Gi pravi site ocekuvani bucket-i vo izbraniot period, vklucuvajki gi
i tie kade sto nema nitu edna prodazba.
*/
export function generateSalesTrendBuckets(fromDate, toDate, binSize) {
  const startDate = parseDateOnly(fromDate);
  const endDate = parseDateOnly(toDate);

  if (endDate < startDate) {
    throw new Error('toDate cannot be before fromDate.');
  }

  const periodEnd = new Date(
    endDate.getTime() + MILLISECONDS_PER_DAY - 1,
  );

  let currentBucket = getCoordinateBucketStart(startDate, binSize);
  const buckets = [];

  while (currentBucket.getTime() <= periodEnd.getTime()) {
    buckets.push(currentBucket.toISOString());
    currentBucket = incrementBucket(currentBucket, binSize);
  }

  return buckets;
}

/*
Gi prifakja razlicnite formi na izbran proizvod i gi pretvora vo edna
ista vnatresna forma so productId i productName.
*/
function normalizeSelectedProduct(product) {
  if (typeof product === 'string') {
    return {
      productId: product,
      productName: '',
    };
  }

  return {
    productId: product.productId ?? product.id,
    productName: product.productName ?? product.name,
  };
}

/*
Pravi mala lista na proizvodi od query rezultatot i od nea gi razresuva
izbranite ID-a vo objekti sto imaat i ID i citlivo ime.
*/
function resolveAnalyticsProducts(rawRows, selectedProducts = []) {
  const productCatalog = new Map();

  for (const row of rawRows) {
    if (
      row.productId &&
      row.productName &&
      !productCatalog.has(row.productId)
    ) {
      productCatalog.set(row.productId, {
        productId: row.productId,
        productName: row.productName,
      });
    }
  }

  if (selectedProducts.length === 0) {
    return Array.from(productCatalog.values());
  }

  return selectedProducts
    .map(normalizeSelectedProduct)
    .map((product) => {
      const catalogProduct = productCatalog.get(product.productId);

      return {
        productId: product.productId,
        productName:
          product.productName ||
          catalogProduct?.productName ||
          product.productId,
      };
    })
    .filter((product) => Boolean(product.productId));
}

/*
Od stationAvailableAt i completedAt ja presmetuva realnata dolzina na
podgotovka vo minuti. Za nevalidni ili negativni vreminja vrakja null.
*/
function calculateTicketDurationMinutes(stationAvailableAt, completedAt) {
  const startedAtMs = new Date(stationAvailableAt).getTime();
  const completedAtMs = new Date(completedAt).getTime();

  if (Number.isNaN(startedAtMs) || Number.isNaN(completedAtMs)) {
    return null;
  }

  const durationMs = completedAtMs - startedAtMs;

  if (durationMs <= 0) {
    return null;
  }

  return durationMs / MILLISECONDS_PER_MINUTE;
}

/*
Go koristi istiot bucket generator za da gi dobie site biznis denovi
vo periodot.
*/
function getAnalyticsBusinessDayBuckets(fromDate, toDate) {
  return generateSalesTrendBuckets(fromDate, toDate, 'day');
}

/*
Za eden red proveruva na koj biznis den mu pripagja negovoto completedAt.
*/
function getRowBusinessDayBucket(
  row,
  { timeZone, businessDayCutoff },
) {
  return getSalesTrendBucketStart(row.completedAt, 'day', {
    timeZone,
    businessDayCutoff,
  });
}

/*
Gi zadrzuva samo redovite cii completedAt pagja vo izbraniot biznis
period. Ova e korisna dopolnitelna proverka iako query-to vekje treba
da donese samo relevantni redovi.
*/
function filterRowsByBusinessPeriod(
  rawRows,
  { fromDate, toDate, timeZone, businessDayCutoff },
) {
  const validBuckets = new Set(
    getAnalyticsBusinessDayBuckets(fromDate, toDate),
  );

  return rawRows.filter((row) => {
    const rowBucket = getRowBusinessDayBucket(row, {
      timeZone,
      businessDayCutoff,
    });

    return validBuckets.has(rowBucket);
  });
}

/*
VLEZ:
products = vekje sobran rezultat, na primer:
[{ productId: 'p1', productName: 'Espresso', completedUnits: 120 }]
topN = kolku od najprodavanite da gi zadrzime, na primer 5.

IZLEZ: minimalna frontend forma bez productId, sortirana od najgolem kon
najmala kolicina i skratena na Top N. Ovaa funkcija ne raboti direktno
so rawRows.
*/
export function toProductRankingItems(products, topN) {
  const parsedTopN = Number(topN);
  const safeTopN =
    Number.isInteger(parsedTopN) && parsedTopN > 0
      ? parsedTopN
      : products.length;

  return products
    .map((product) => ({
      productName: product.productName ?? product.name,
      completedUnits: toCompletedQuantity(product.completedUnits),
    }))
    .sort((firstProduct, secondProduct) => {
      if (secondProduct.completedUnits !== firstProduct.completedUnits) {
        return secondProduct.completedUnits - firstProduct.completedUnits;
      }

      return firstProduct.productName.localeCompare(
        secondProduct.productName,
      );
    })
    .slice(0, safeTopN);
}

/*
GLAVNA FUNKCIJA ZA PRODUCT RANKING.

VLEZ:
- rawRows: po eden red za sekoja zavrsena product-line. Potrebni se
  productId, productName, categoryId, quantity i completedAt.
- options: zaednickite period options plus:
  { categoryId: 'category-coffee' | '', topN: 10 }
  Prazno categoryId znaci deka gi gledame site kategorii.

IZLEZ:
{ items: [{ productName, completedUnits }] }
`completedUnits` e SUM(quantity) za proizvodot vo izbraniot period.
*/
export function buildProductRankingItems(
  rawRows,
  {
    fromDate,
    toDate,
    timeZone,
    businessDayCutoff,
    categoryId = '',
    topN = 10,
  },
) {
  const periodRows = filterRowsByBusinessPeriod(rawRows, {
    fromDate,
    toDate,
    timeZone,
    businessDayCutoff,
  });

  const products = new Map();

  for (const row of periodRows) {
    if (categoryId && row.categoryId !== categoryId) {
      continue;
    }

    if (!products.has(row.productId)) {
      products.set(row.productId, {
        productId: row.productId,
        productName: row.productName,
        completedUnits: 0,
      });
    }

    products.get(row.productId).completedUnits += toCompletedQuantity(
      row.quantity,
    );
  }

  return {
    items: toProductRankingItems(Array.from(products.values()), topN),
  };
}

/*
VLEZ: fromDate i toDate kako YYYY-MM-DD.
IZLEZ: 'hour', 'day', 'week', 'month', 'quarter' ili 'year'.
Ova samo bira kolku golema da bide edna tocka na trend grafikonot.
*/
export function determineSalesTrendBinSize(fromDate, toDate) {
  const dayCount = calculateInclusiveDayCount(fromDate, toDate);

  if (dayCount >= SALES_TREND_YEAR_THRESHOLD) {
    return 'year';
  }

  if (dayCount >= SALES_TREND_QUARTER_THRESHOLD) {
    return 'quarter';
  }

  if (dayCount >= SALES_TREND_MONTH_THRESHOLD) {
    return 'month';
  }

  if (dayCount >= SALES_TREND_WEEK_THRESHOLD) {
    return 'week';
  }

  if (dayCount >= SALES_TREND_DAY_THRESHOLD) {
    return 'day';
  }

  return 'hour';
}

/*
VLEZ:
- rows: raw product redovi so productId, productName, quantity, completedAt
- binSize: na primer 'day'
- time options: { timeZone, businessDayCutoff }

IZLEZ: ravna lista kako:
[{ productId, productName, bucketStart, completedUnits }]
Ako Espresso se pojavil vo pet reda vo ist den, ovde stanuva eden red.
*/
export function aggregateSalesTrendRows(
  rows,
  binSize,
  { timeZone, businessDayCutoff },
) {
  const totalsByProductAndBucket = new Map();

  for (const row of rows) {
    const completedUnits = toCompletedQuantity(
      row.quantity ?? row.completedUnits,
    );

    if (!row.productId || !row.productName || completedUnits === 0) {
      continue;
    }

    const bucketStart = getSalesTrendBucketStart(
      row.completedAt,
      binSize,
      { timeZone, businessDayCutoff },
    );

    const key = `${row.productId}|${bucketStart}`;

    if (!totalsByProductAndBucket.has(key)) {
      totalsByProductAndBucket.set(key, {
        productId: row.productId,
        productName: row.productName,
        bucketStart,
        completedUnits: 0,
      });
    }

    totalsByProductAndBucket.get(key).completedUnits += completedUnits;
  }

  return Array.from(totalsByProductAndBucket.values());
}

/*
VLEZ:
- rows: rezultatot od aggregateSalesTrendRows
- selectedProducts: [{ productId, productName }]

IZLEZ: po edna serija za proizvod:
[{ productId, productName, points: [{ bucketStart, completedUnits }] }]
Izbran proizvod ostanuva prisuten i koga nema nijaden zavrsen red.
*/
export function groupSalesTrendRowsByProduct(
  rows,
  selectedProducts = [],
) {
  const products = new Map();

  for (const product of selectedProducts) {
    const normalizedProduct = normalizeSelectedProduct(product);

    products.set(normalizedProduct.productId, {
      productId: normalizedProduct.productId,
      productName: normalizedProduct.productName,
      points: [],
    });
  }

  for (const row of rows) {
    if (!products.has(row.productId)) {
      products.set(row.productId, {
        productId: row.productId,
        productName: row.productName,
        points: [],
      });
    }

    products.get(row.productId).points.push({
      bucketStart: row.bucketStart,
      completedUnits: row.completedUnits,
    });
  }

  return Array.from(products.values());
}

/*
VLEZ i IZLEZ: product series od prethodnata funkcija.
Edinstvenata promena e sto points se podreduvaat od najran kon najdocen
bucket. Originalniot array ne se menuva.
*/
export function sortSalesTrendPoints(productSeries) {
  return productSeries.map((product) => ({
    ...product,
    points: [...product.points].sort(
      (firstPoint, secondPoint) =>
        new Date(firstPoint.bucketStart).getTime() -
        new Date(secondPoint.bucketStart).getTime(),
    ),
  }));
}

/*
VLEZ:
- productSeries: serii so postoeckite points
- expectedBuckets: site ISO bucketStart vrednosti sto mora da se pojavat

IZLEZ: sekoj proizvod ima tocka za sekoj ocekuvan bucket. Ako vo toj
bucket nemalo zavrseni edinici, completedUnits e 0.
*/
export function fillMissingSalesTrendBuckets(
  productSeries,
  expectedBuckets,
) {
  return productSeries.map((product) => {
    const pointsByBucket = new Map(
      product.points.map((point) => [
        point.bucketStart,
        point.completedUnits,
      ]),
    );

    return {
      ...product,
      points: expectedBuckets.map((bucketStart) => ({
        bucketStart,
        completedUnits: pointsByBucket.get(bucketStart) ?? 0,
      })),
    };
  });
}

/*
Go pretvora interniot ISO bucket vo kratka etiketa sto korisnikot moze
lesno da ja procita na oskata ili vo tooltip.
*/
export function formatSalesTrendBucketLabel(
  bucketStart,
  binSize,
  businessDayCutoff,
) {
  const bucket = new Date(bucketStart);

  if (binSize === 'hour') {
    const cutoffMinutes = parseBusinessDayCutoff(businessDayCutoff);
    const displayedHour = new Date(
      bucket.getTime() + cutoffMinutes * MILLISECONDS_PER_MINUTE,
    );

    return `${String(displayedHour.getUTCHours()).padStart(2, '0')}:00`;
  }

  if (binSize === 'day') {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'UTC',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(bucket);
  }

  if (binSize === 'week') {
    const dateLabel = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'short',
    }).format(bucket);

    return `Week of ${dateLabel}`;
  }

  if (binSize === 'month') {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'UTC',
      month: 'short',
      year: 'numeric',
    }).format(bucket);
  }

  if (binSize === 'quarter') {
    const quarter = Math.floor(bucket.getUTCMonth() / 3) + 1;
    return `Q${quarter} ${bucket.getUTCFullYear()}`;
  }

  return String(bucket.getUTCFullYear());
}

/*
VLEZ:
- productSeries so ISO bucketStart
- { binSize, businessDayCutoff }

IZLEZ za Nivo line graph:
[{ productName, color, points: [{ bucketLabel, completedUnits }] }]
Ovaa funkcija samo formatira; ne sobira novi podatoci.
*/
export function toProductSalesTrendSeries(
  productSeries,
  { binSize, businessDayCutoff },
) {
  return productSeries.map((product, productIndex) => ({
    productName: product.productName,
    color:
      PRODUCT_SERIES_COLORS[
        productIndex % PRODUCT_SERIES_COLORS.length
      ],
    points: product.points.map((point) => ({
      bucketLabel: formatSalesTrendBucketLabel(
        point.bucketStart,
        binSize,
        businessDayCutoff,
      ),
      completedUnits: point.completedUnits,
    })),
  }));
}

/*
GLAVNA FUNKCIJA ZA SALES TRENDS.

VLEZ:
- rawRows: productId, productName, quantity i completedAt se dovolni
- options: zaednickite period options plus:
  { selectedProducts: [{ productId: 'p1', productName: 'Espresso' }] }

IZLEZ:
{
  series: [{ productName, color, points: [{ bucketLabel, completedUnits }] }]
}
Sekoj izbran proizvod e posebna linija na grafikonot.
*/
export function buildProductSalesTrendSeries(
  rawRows,
  {
    fromDate,
    toDate,
    timeZone,
    businessDayCutoff,
    selectedProducts = [],
  },
) {
  const binSize = determineSalesTrendBinSize(fromDate, toDate);
  const expectedBuckets = generateSalesTrendBuckets(
    fromDate,
    toDate,
    binSize,
  );
  const expectedBucketSet = new Set(expectedBuckets);
  const products = resolveAnalyticsProducts(rawRows, selectedProducts);
  const selectedProductIds = new Set(
    products.map((product) => product.productId),
  );
  const relevantRows = rawRows.filter((row) =>
    selectedProductIds.has(row.productId),
  );
  const aggregatedRows = aggregateSalesTrendRows(
    relevantRows,
    binSize,
    { timeZone, businessDayCutoff },
  ).filter((row) => expectedBucketSet.has(row.bucketStart));
  const groupedRows = groupSalesTrendRowsByProduct(
    aggregatedRows,
    products,
  );
  const filledSeries = fillMissingSalesTrendBuckets(
    groupedRows,
    expectedBuckets,
  );
  const sortedSeries = sortSalesTrendPoints(filledSeries);

  return {
    series: toProductSalesTrendSeries(sortedSeries, {
      binSize,
      businessDayCutoff,
    }),
  };
}

/*
Go pretvora JavaScript redosledot Sunday=0 vo nasiot redosled Monday=0,
za weekday kolonite sekogas da se naredeni od ponedelnik do nedela.
*/
function getMondayFirstWeekdayIndex(businessDayBucket) {
  const javascriptDay = new Date(businessDayBucket).getUTCDay();
  return (javascriptDay + 6) % 7;
}

/*
GLAVNA FUNKCIJA ZA PRODUCT/TIME HEATMAP.

VLEZ:
- rawRows: productId, productName, quantity i completedAt
- options: zaednickite period options plus selectedProducts vo forma:
  [{ productId: 'p1', productName: 'Espresso' }]

IZLEZ:
{ rows: [{ productName, days: [{ weekday, averageCompletedUnits }] }] }
Eden proizvod e eden red; Monday-Sunday se kolonite. Ako izbraniot
period voopsto nema odreden weekday, vrednosta e null, ne 0.
*/
export function buildProductTimeHeatmapRows(
  rawRows,
  {
    fromDate,
    toDate,
    timeZone,
    businessDayCutoff,
    selectedProducts = [],
  },
) {
  const periodRows = filterRowsByBusinessPeriod(rawRows, {
    fromDate,
    toDate,
    timeZone,
    businessDayCutoff,
  });
  const products = resolveAnalyticsProducts(rawRows, selectedProducts);
  const businessDayBuckets = getAnalyticsBusinessDayBuckets(
    fromDate,
    toDate,
  );
  const weekdayOccurrences = Array(7).fill(0);

  for (const bucket of businessDayBuckets) {
    const weekdayIndex = getMondayFirstWeekdayIndex(bucket);
    weekdayOccurrences[weekdayIndex] += 1;
  }

  const productTotals = new Map();

  for (const product of products) {
    productTotals.set(product.productId, new Map());
  }

  for (const row of periodRows) {
    const productDayTotals = productTotals.get(row.productId);

    if (!productDayTotals) {
      continue;
    }

    const businessDayBucket = getRowBusinessDayBucket(row, {
      timeZone,
      businessDayCutoff,
    });
    const currentUnits = productDayTotals.get(businessDayBucket) ?? 0;

    productDayTotals.set(
      businessDayBucket,
      currentUnits + toCompletedQuantity(row.quantity),
    );
  }

  const rows = products.map((product) => {
    const productDayTotals = productTotals.get(product.productId);
    const weekdayTotals = Array(7).fill(0);

    for (const bucket of businessDayBuckets) {
      const weekdayIndex = getMondayFirstWeekdayIndex(bucket);
      weekdayTotals[weekdayIndex] += productDayTotals.get(bucket) ?? 0;
    }

    return {
      productName: product.productName,
      days: PRODUCT_WEEKDAYS.map((weekday, weekdayIndex) => {
        const occurrences = weekdayOccurrences[weekdayIndex];

        return {
          weekday,
          averageCompletedUnits:
            occurrences === 0
              ? null
              : roundAnalyticsNumber(
                  weekdayTotals[weekdayIndex] / occurrences,
                  1,
                ),
        };
      }),
    };
  });

  return { rows };
}

/*
GLAVNA FUNKCIJA ZA TICKET-TIME DEVIATION.

VLEZ:
- rawRows: ticketId, productId/productName, employeeId/employeeName,
  stationAvailableAt i completedAt
- options: zaednickite period options plus:
  {
    selectedProduct: { productId: 'p1', productName: 'Espresso' },
    minimumTicketCount: 5
  }

IZLEZ:
{
  product: { name },
  overallAverageMinutes,
  items: [{ employeeName, averageMinutes, relevantTicketCount }]
}
Eden tiket se broi samo ednas iako proizvodot se pojavil vo povekje lines.
*/
export function buildTicketTimeDeviationResponse(
  rawRows,
  {
    fromDate,
    toDate,
    timeZone,
    businessDayCutoff,
    selectedProduct,
    minimumTicketCount = 5,
  },
) {
  const [product] = resolveAnalyticsProducts(rawRows, [selectedProduct]);

  if (!product) {
    throw new Error('A valid product must be selected.');
  }

  const periodRows = filterRowsByBusinessPeriod(rawRows, {
    fromDate,
    toDate,
    timeZone,
    businessDayCutoff,
  });
  const relevantTickets = new Map();

  for (const row of periodRows) {
    if (row.productId !== product.productId) {
      continue;
    }

    if (relevantTickets.has(row.ticketId)) {
      continue;
    }

    const durationMinutes = calculateTicketDurationMinutes(
      row.stationAvailableAt,
      row.completedAt,
    );

    if (durationMinutes === null) {
      continue;
    }

    relevantTickets.set(row.ticketId, {
      employeeId: row.employeeId,
      employeeName: row.employeeName ?? 'Unknown employee',
      durationMinutes,
    });
  }

  const tickets = Array.from(relevantTickets.values());
  const totalDuration = tickets.reduce(
    (total, ticket) => total + ticket.durationMinutes,
    0,
  );
  const overallAverageMinutes =
    tickets.length === 0
      ? 0
      : roundAnalyticsNumber(totalDuration / tickets.length, 1);
  const employees = new Map();

  for (const ticket of tickets) {
    const employeeKey = ticket.employeeId ?? ticket.employeeName;

    if (!employees.has(employeeKey)) {
      employees.set(employeeKey, {
        employeeName: ticket.employeeName,
        totalDurationMinutes: 0,
        relevantTicketCount: 0,
      });
    }

    const employee = employees.get(employeeKey);
    employee.totalDurationMinutes += ticket.durationMinutes;
    employee.relevantTicketCount += 1;
  }

  const items = Array.from(employees.values())
    .filter(
      (employee) => employee.relevantTicketCount >= minimumTicketCount,
    )
    .map((employee) => ({
      employeeName: employee.employeeName,
      averageMinutes: roundAnalyticsNumber(
        employee.totalDurationMinutes / employee.relevantTicketCount,
        1,
      ),
      relevantTicketCount: employee.relevantTicketCount,
    }))
    .sort((firstEmployee, secondEmployee) => {
      if (firstEmployee.averageMinutes !== secondEmployee.averageMinutes) {
        return firstEmployee.averageMinutes - secondEmployee.averageMinutes;
      }

      return firstEmployee.employeeName.localeCompare(
        secondEmployee.employeeName,
      );
    });

  return {
    product: { name: product.productName },
    overallAverageMinutes,
    items,
  };
}

/*
GLAVNA FUNKCIJA ZA VOLUME VS SPEED MATRIX.

VLEZ:
- rawRows so ticketId, product/category IDs i iminja, quantity,
  priceSold, priceMade, stationAvailableAt, completedAt
- options: samo zaednickite period options

IZLEZ:
{
  series: [{
    categoryName,
    products: [{ productName, completedUnits, unitsPerMinute,
                 grossMarginPercentage }]
  }]
}
Eden product e edna scatter tocka. Volumenot e completedUnits, brzinata
e unitsPerMinute, a goleminata na tockata moze da ja koristi marginata.
*/
export function buildVolumeSpeedMatrixSeries(
  rawRows,
  { fromDate, toDate, timeZone, businessDayCutoff },
) {
  const periodRows = filterRowsByBusinessPeriod(rawRows, {
    fromDate,
    toDate,
    timeZone,
    businessDayCutoff,
  });
  const ticketProductGroups = new Map();

  for (const row of periodRows) {
    const quantity = toCompletedQuantity(row.quantity);
    const durationMinutes = calculateTicketDurationMinutes(
      row.stationAvailableAt,
      row.completedAt,
    );

    if (quantity === 0 || durationMinutes === null) {
      continue;
    }

    const key = `${row.ticketId}|${row.productId}`;

    if (!ticketProductGroups.has(key)) {
      ticketProductGroups.set(key, {
        productId: row.productId,
        productName: row.productName,
        categoryId: row.categoryId,
        categoryName: row.categoryName,
        completedUnits: 0,
        durationMinutes,
        revenue: 0,
        cost: 0,
      });
    }

    const group = ticketProductGroups.get(key);
    group.completedUnits += quantity;

    const priceSold = Number(row.priceSold);
    const priceMade = Number(row.priceMade);

    if (Number.isFinite(priceSold)) {
      group.revenue += priceSold * quantity;
    }

    if (Number.isFinite(priceMade)) {
      group.cost += priceMade * quantity;
    }
  }

  const products = new Map();

  for (const ticketProduct of ticketProductGroups.values()) {
    if (!products.has(ticketProduct.productId)) {
      products.set(ticketProduct.productId, {
        productName: ticketProduct.productName,
        categoryId: ticketProduct.categoryId,
        categoryName: ticketProduct.categoryName,
        completedUnits: 0,
        totalRelevantMinutes: 0,
        revenue: 0,
        cost: 0,
      });
    }

    const product = products.get(ticketProduct.productId);
    product.completedUnits += ticketProduct.completedUnits;
    product.totalRelevantMinutes += ticketProduct.durationMinutes;
    product.revenue += ticketProduct.revenue;
    product.cost += ticketProduct.cost;
  }

  const categories = new Map();

  for (const product of products.values()) {
    const categoryKey =
      product.categoryId ?? product.categoryName ?? 'unknown-category';

    if (!categories.has(categoryKey)) {
      categories.set(categoryKey, {
        categoryName: product.categoryName ?? 'Unknown category',
        products: [],
      });
    }

    const unitsPerMinute =
      product.totalRelevantMinutes === 0
        ? 0
        : product.completedUnits / product.totalRelevantMinutes;
    const grossMarginPercentage =
      product.revenue === 0
        ? 0
        : ((product.revenue - product.cost) / product.revenue) * 100;

    categories.get(categoryKey).products.push({
      productName: product.productName,
      completedUnits: roundAnalyticsNumber(product.completedUnits, 0),
      unitsPerMinute: roundAnalyticsNumber(unitsPerMinute, 2),
      grossMarginPercentage: roundAnalyticsNumber(
        grossMarginPercentage,
        1,
      ),
    });
  }

  const series = Array.from(categories.values())
    .map((category) => ({
      ...category,
      products: category.products.sort((firstProduct, secondProduct) => {
        if (firstProduct.completedUnits !== secondProduct.completedUnits) {
          return secondProduct.completedUnits - firstProduct.completedUnits;
        }

        return firstProduct.productName.localeCompare(
          secondProduct.productName,
        );
      }),
    }))
    .sort((firstCategory, secondCategory) =>
      firstCategory.categoryName.localeCompare(secondCategory.categoryName),
    );

  return { series };
}

/*
GLAVNA FUNKCIJA ZA PARETO.

VLEZ:
- rawRows: product/category IDs i iminja, quantity i completedAt
- options: zaednickite period options plus:
  { groupBy: 'item' | 'category', leadingItemCount: 5 }

IZLEZ:
{ items: [{ id, label, completedUnits, isOther, cumulativePercentage }] }
Koga groupBy e item, proizvodite posle leadingItemCount se spojuvaat vo
Other. Koga e category, gi vrakjame site kategorii.
*/
export function buildProductParetoItems(
  rawRows,
  {
    fromDate,
    toDate,
    timeZone,
    businessDayCutoff,
    groupBy = 'item',
    leadingItemCount = 5,
  },
) {
  if (!['item', 'category'].includes(groupBy)) {
    throw new Error('Pareto groupBy must be item or category.');
  }

  const periodRows = filterRowsByBusinessPeriod(rawRows, {
    fromDate,
    toDate,
    timeZone,
    businessDayCutoff,
  });
  const groups = new Map();

  for (const row of periodRows) {
    const quantity = toCompletedQuantity(row.quantity);

    if (quantity === 0) {
      continue;
    }

    const id = groupBy === 'category' ? row.categoryId : row.productId;
    const label =
      groupBy === 'category' ? row.categoryName : row.productName;

    if (!id || !label) {
      continue;
    }

    if (!groups.has(id)) {
      groups.set(id, {
        id,
        label,
        completedUnits: 0,
        isOther: false,
      });
    }

    groups.get(id).completedUnits += quantity;
  }

  const rankedItems = Array.from(groups.values()).sort(
    (firstItem, secondItem) => {
      if (firstItem.completedUnits !== secondItem.completedUnits) {
        return secondItem.completedUnits - firstItem.completedUnits;
      }

      return firstItem.label.localeCompare(secondItem.label);
    },
  );

  let displayedItems;

  if (groupBy === 'category') {
    displayedItems = rankedItems;
  } else {
    const leadingItems = rankedItems.slice(0, leadingItemCount);
    const otherCompletedUnits = rankedItems
      .slice(leadingItemCount)
      .reduce((total, item) => total + item.completedUnits, 0);

    displayedItems = [
      ...leadingItems,
      ...(otherCompletedUnits > 0
        ? [
            {
              id: 'other-products',
              label: 'Other',
              completedUnits: otherCompletedUnits,
              isOther: true,
            },
          ]
        : []),
    ];
  }

  const totalCompletedUnits = displayedItems.reduce(
    (total, item) => total + item.completedUnits,
    0,
  );
  let runningCompletedUnits = 0;

  const items = displayedItems.map((item) => {
    runningCompletedUnits += item.completedUnits;

    return {
      ...item,
      completedUnits: roundAnalyticsNumber(item.completedUnits, 0),
      cumulativePercentage:
        totalCompletedUnits === 0
          ? 0
          : roundAnalyticsNumber(
              (runningCompletedUnits / totalCompletedUnits) * 100,
              1,
            ),
    };
  });

  return { items };
}

/*
Ovie redovi se samo mala simulacija na rezultat sto bi dosol od query.
Gi koristime za racna proverka dodeka se povrze vistinskiot backend.
*/
export const mockCompletedProductRows = [
  {
    lineId: 'line-1',
    ticketId: 'ticket-101',
    productId: 'product-cappuccino',
    productName: 'Cappuccino',
    categoryId: 'category-coffee',
    categoryName: 'Coffee',
    employeeId: 'employee-peter',
    employeeName: 'Peter',
    quantity: 2,
    priceSold: 3.5,
    priceMade: 1.1,
    stationAvailableAt: '2026-08-03T06:00:00.000Z',
    completedAt: '2026-08-03T06:04:00.000Z',
  },
  {
    lineId: 'line-2',
    ticketId: 'ticket-102',
    productId: 'product-espresso',
    productName: 'Espresso',
    categoryId: 'category-coffee',
    categoryName: 'Coffee',
    employeeId: 'employee-marc',
    employeeName: 'Marc',
    quantity: 3,
    priceSold: 2.5,
    priceMade: 0.7,
    stationAvailableAt: '2026-08-03T07:00:00.000Z',
    completedAt: '2026-08-03T07:06:00.000Z',
  },
  {
    lineId: 'line-3',
    ticketId: 'ticket-103',
    productId: 'product-mojito',
    productName: 'Mojito',
    categoryId: 'category-cocktails',
    categoryName: 'Cocktails',
    employeeId: 'employee-anna',
    employeeName: 'Anna',
    quantity: 2,
    priceSold: 8,
    priceMade: 2.8,
    stationAvailableAt: '2026-08-04T18:00:00.000Z',
    completedAt: '2026-08-04T18:08:00.000Z',
  },
  {
    lineId: 'line-4',
    ticketId: 'ticket-104',
    productId: 'product-cappuccino',
    productName: 'Cappuccino',
    categoryId: 'category-coffee',
    categoryName: 'Coffee',
    employeeId: 'employee-marc',
    employeeName: 'Marc',
    quantity: 1,
    priceSold: 3.5,
    priceMade: 1.1,
    stationAvailableAt: '2026-08-05T08:00:00.000Z',
    completedAt: '2026-08-05T08:05:30.000Z',
  },
  {
    lineId: 'line-5',
    ticketId: 'ticket-105',
    productId: 'product-wine',
    productName: 'Wine',
    categoryId: 'category-cocktails',
    categoryName: 'Cocktails',
    employeeId: 'employee-anna',
    employeeName: 'Anna',
    quantity: 4,
    priceSold: 6,
    priceMade: 2.5,
    stationAvailableAt: '2026-08-06T19:00:00.000Z',
    completedAt: '2026-08-06T19:03:00.000Z',
  },
  {
    lineId: 'line-6',
    ticketId: 'ticket-106',
    productId: 'product-espresso',
    productName: 'Espresso',
    categoryId: 'category-coffee',
    categoryName: 'Coffee',
    employeeId: 'employee-peter',
    employeeName: 'Peter',
    quantity: 1,
    priceSold: 2.5,
    priceMade: 0.7,
    stationAvailableAt: '2026-08-07T01:25:00.000Z',
    completedAt: '2026-08-07T01:30:00.000Z',
  },
];

/*
Ovie povici se gotovi mali primeri so koi moze vednas da se vidi formata
sto ja vrakja sekoj product builder.
*/
const mockSharedOptions = {
  fromDate: '2026-08-03',
  toDate: '2026-08-09',
  timeZone: 'Europe/Skopje',
  businessDayCutoff: '04:00',
};

export const mockProductRankingResult = buildProductRankingItems(
  mockCompletedProductRows,
  {
    ...mockSharedOptions,
    categoryId: '',
    topN: 5,
  },
);

export const mockSalesTrendResult = buildProductSalesTrendSeries(
  mockCompletedProductRows,
  {
    ...mockSharedOptions,
    selectedProducts: [
      'product-cappuccino',
      'product-espresso',
      'product-mojito',
    ],
  },
);

export const mockHeatmapResult = buildProductTimeHeatmapRows(
  mockCompletedProductRows,
  {
    ...mockSharedOptions,
    selectedProducts: [
      'product-cappuccino',
      'product-espresso',
      'product-mojito',
    ],
  },
);

export const mockTicketDeviationResult =
  buildTicketTimeDeviationResponse(mockCompletedProductRows, {
    ...mockSharedOptions,
    selectedProduct: 'product-cappuccino',
    minimumTicketCount: 1,
  });

export const mockVolumeSpeedResult = buildVolumeSpeedMatrixSeries(
  mockCompletedProductRows,
  mockSharedOptions,
);

export const mockItemParetoResult = buildProductParetoItems(
  mockCompletedProductRows,
  {
    ...mockSharedOptions,
    groupBy: 'item',
    leadingItemCount: 5,
  },
);

export const mockCategoryParetoResult = buildProductParetoItems(
  mockCompletedProductRows,
  {
    ...mockSharedOptions,
    groupBy: 'category',
  },
);
