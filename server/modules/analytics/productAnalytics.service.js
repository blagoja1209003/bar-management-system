'use strict';

const repository = require('./productAnalytics.repository');
const { resolveAnalyticsDateRange, formatBusinessDayCutoff } = require('../../lib/analytics/dateRange');
const math = require('../../lib/analytics/productAnalyticsMath');
const { NotFoundError } = require('../../lib/errors');

async function commonContext(establishment, query) {
  const { fromDate, toDate } = resolveAnalyticsDateRange(establishment, query);
  const rawRows = await repository.getCompletedProductRows(establishment.id, { fromDate, toDate });
  const timeContext = { fromDate, toDate, timeZone: establishment.ianaTimeZone, businessDayCutoff: formatBusinessDayCutoff(establishment.businessDayCutoff) };
  return { rawRows, timeContext };
}

function resolveSelectedProducts(catalogProducts, productIds) {
  if (!productIds || productIds.length === 0) {
    return catalogProducts.map((p) => ({ productId: p.id, productName: p.name }));
  }
  const byId = new Map(catalogProducts.map((p) => [p.id, p.name]));
  return productIds.map((id) => ({ productId: id, productName: byId.get(id) || id }));
}

const productAnalyticsService = {
  async getRanking(establishment, query) {
    const { rawRows, timeContext } = await commonContext(establishment, query);
    const [categories, catalogProducts] = await Promise.all([
      repository.listMenuCategories(establishment.id),
      repository.listMenuItemsAsProducts(establishment.id),
    ]);

    const result = math.buildProductRankingItems(rawRows, {
      ...timeContext, categoryId: query.categoryId || '', topN: query.topN || 10, catalogProducts,
    });

    return { filterOptions: { menuCategories: categories }, dataQuality: { warnings: [] }, items: result.items };
  },

  async getSalesTrends(establishment, query) {
    const { rawRows, timeContext } = await commonContext(establishment, query);
    const catalogProducts = await repository.listMenuItemsAsProducts(establishment.id);
    const selectedProducts = resolveSelectedProducts(catalogProducts, query.productIds);

    const result = math.buildProductSalesTrendSeries(rawRows, { ...timeContext, selectedProducts });

    const warnings = [];
    if ((query.productIds || []).length > 5) warnings.push('At most five products may be selected — extra selections were ignored.');

    return {
      filterOptions: { products: catalogProducts.map((p) => ({ id: p.id, name: p.name })) },
      dataQuality: { warnings },
      series: result.series,
    };
  },

  async getTimeHeatmap(establishment, query) {
    const { rawRows, timeContext } = await commonContext(establishment, query);
    const catalogProducts = await repository.listMenuItemsAsProducts(establishment.id);
    const selectedProducts = resolveSelectedProducts(catalogProducts, query.productIds);

    const result = math.buildProductTimeHeatmapRows(rawRows, { ...timeContext, selectedProducts });

    const warnings = [];
    if ((query.productIds || []).length > 5) warnings.push('At most five products may be selected — extra selections were ignored.');

    return {
      filterOptions: { products: catalogProducts.map((p) => ({ id: p.id, name: p.name })) },
      dataQuality: { warnings },
      rows: result.rows,
    };
  },

  async getTicketTimeDeviation(establishment, query) {
    const { rawRows, timeContext } = await commonContext(establishment, query);
    const catalogProducts = await repository.listMenuItemsAsProducts(establishment.id);

    if (!query.productId) throw new NotFoundError('PRODUCT_REQUIRED', 'A productId is required for this view.');
    const catalogMatch = catalogProducts.find((p) => p.id === query.productId);
    if (!catalogMatch) throw new NotFoundError('PRODUCT_NOT_FOUND', 'No such product.');

    let result;
    try {
      result = math.buildTicketTimeDeviationResponse(rawRows, {
        ...timeContext,
        selectedProduct: { productId: catalogMatch.id, productName: catalogMatch.name },
        minimumTicketCount: 5,
      });
    } catch (err) {
      result = { product: { name: catalogMatch.name }, overallAverageMinutes: 0, items: [] };
    }

    return {
      product: result.product,
      overallAverageMinutes: result.overallAverageMinutes,
      filterOptions: { products: catalogProducts.map((p) => ({ id: p.id, name: p.name })) },
      dataQuality: { warnings: [] },
      items: result.items,
    };
  },

  async getVolumeSpeedMatrix(establishment, query) {
    const { rawRows, timeContext } = await commonContext(establishment, query);
    const catalogProducts = await repository.listMenuItemsAsProducts(establishment.id);
    const result = math.buildVolumeSpeedMatrixSeries(rawRows, { ...timeContext, catalogProducts });

    const warnings = [];
    if (!result.priceDataAvailable) {
      warnings.push(`Product pricing has not been recorded yet — gross margin is shown as a placeholder (${math.PLACEHOLDER_GROSS_MARGIN_PERCENTAGE}%), not a real value.`);
    }

    return { filterOptions: {}, dataQuality: { warnings }, series: result.series };
  },

  async getPareto(establishment, query) {
    const { rawRows, timeContext } = await commonContext(establishment, query);
    const result = math.buildProductParetoItems(rawRows, { ...timeContext, groupBy: query.groupBy || 'item' });
    return { filterOptions: {}, dataQuality: { warnings: [] }, items: result.items };
  },
};

module.exports = productAnalyticsService;