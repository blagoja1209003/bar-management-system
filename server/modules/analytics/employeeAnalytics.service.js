'use strict';

const repository = require('./employeeAnalytics.repository');
const productRepository = require('./productAnalytics.repository');
const { resolveAnalyticsDateRange, formatBusinessDayCutoff, computeBusinessRangeBounds } = require('../../lib/analytics/dateRange');
const math = require('../../lib/analytics/employeeAnalyticsMath');
const { NotFoundError } = require('../../lib/errors');

async function commonContext(establishment, query) {
  const { fromDate, toDate } = resolveAnalyticsDateRange(establishment, query);
  const rawRows = await repository.getCompletedRows(establishment.id, { fromDate, toDate });
  const timeContext = { fromDate, toDate, timeZone: establishment.ianaTimeZone, businessDayCutoff: formatBusinessDayCutoff(establishment.businessDayCutoff) };
  return { rawRows, timeContext };
}

const employeeAnalyticsService = {
  async getDashboard(establishment, query) {
    const { rawRows, timeContext } = await commonContext(establishment, query);
    const employees = await repository.listActiveEmployees(establishment.id);

    if (!query.employeeId) throw new NotFoundError('EMPLOYEE_REQUIRED', 'An employeeId is required for this view.');

    let result;
    try {
      result = math.buildEmployeeDashboardResponse(rawRows, { ...timeContext, employeeId: query.employeeId, minimumRelevantTickets: 5, comparisonLimit: 3 });
    } catch (err) {
      const catalogMatch = employees.find((e) => e.id === query.employeeId);
      if (!catalogMatch) throw new NotFoundError('EMPLOYEE_NOT_FOUND', 'No such employee.');
      result = { employee: { name: catalogMatch.name }, summary: { finishedTickets: 0, medianTicketMinutes: 0, comparedProducts: 0 }, bestItems: [], worstItems: [] };
    }

    return { ...result, filterOptions: { employees }, dataQuality: { warnings: [] } };
  },

  async getSpeedThroughput(establishment, query) {
    const { rawRows, timeContext } = await commonContext(establishment, query);
    const { start, end } = computeBusinessRangeBounds(establishment, timeContext.fromDate, timeContext.toDate);
    const sessions = await repository.getWorkSessionRows(establishment.id, { start, end });

    const items = math.buildEmployeeSpeedThroughputItems(rawRows, sessions, timeContext);
    return { filterOptions: {}, dataQuality: { warnings: [] }, items };
  },

  async getInactivityQueue(establishment, query) {
    const { timeContext } = await commonContext(establishment, query);
    const { start, end } = computeBusinessRangeBounds(establishment, timeContext.fromDate, timeContext.toDate);
    const observations = await repository.getQueueObservationRows(establishment.id, { start, end });

    const items = math.buildEmployeeInactivityQueueItems(observations, timeContext);
    return { filterOptions: {}, dataQuality: { warnings: [] }, items };
  },

  async getTicketTimeDistribution(establishment, query) {
    const { rawRows, timeContext } = await commonContext(establishment, query);
    const employees = await repository.listActiveEmployees(establishment.id);

    const result = math.buildEmployeeTicketTimeDistributionItems(rawRows, {
      ...timeContext, selectedEmployeeIds: query.employeeIds || [], minimumRelevantTickets: 5, maximumSelectedEmployees: 8,
    });

    const warnings = result.excludedEmployeeNames.length > 0
      ? [`Excluded (fewer than 5 relevant completed tickets): ${result.excludedEmployeeNames.join(', ')}`]
      : [];

    return { filterOptions: { employees }, dataQuality: { warnings }, items: result.items };
  },

  async getCompletionTimeTrend(establishment, query) {
    const { rawRows, timeContext } = await commonContext(establishment, query);
    const employees = await repository.listActiveEmployees(establishment.id);
    const catalogProducts = await productRepository.listMenuItemsAsProducts(establishment.id);

    const selectedProduct = catalogProducts.find(
      (product) => product.id === query.productId,
    );

    if (!selectedProduct) {
      throw new NotFoundError(
        'PRODUCT_NOT_FOUND',
        'No such product.',
      );
    }

    const result = math.buildEmployeeCompletionTimeTrendResponse(rawRows, {
      ...timeContext,
      productId: query.productId,
      productName: selectedProduct.name,
      catalogEmployees: employees,
      selectedEmployeeIds: query.employeeIds || [],
      maximumSelectedEmployees: 5,
    });

    return {
      product: result.product,
      filterOptions: { products: catalogProducts.map((p) => ({ id: p.id, name: p.name })), employees },
      dataQuality: { warnings: [] },
      series: result.series,
    };
  },
};

module.exports = employeeAnalyticsService;
