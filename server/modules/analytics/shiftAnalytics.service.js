'use strict';

const repository = require('./shiftAnalytics.repository');
const productRepository = require('./productAnalytics.repository');
const { resolveAnalyticsDateRange, formatBusinessDayCutoff, formatTimeOnly, computeBusinessRangeBounds } = require('../../lib/analytics/dateRange');
const math = require('../../lib/analytics/shiftAnalyticsMath');

async function commonOptions(establishment, query) {
  const { fromDate, toDate } = resolveAnalyticsDateRange(establishment, query);
  const { start, end } = computeBusinessRangeBounds(establishment, fromDate, toDate);
  const options = {
    fromDate, toDate,
    timeZone: establishment.ianaTimeZone,
    businessDayCutoff: formatBusinessDayCutoff(establishment.businessDayCutoff),
    opensAt: formatTimeOnly(establishment.opensAt),
    closesAt: formatTimeOnly(establishment.closesAt),
  };
  return { options, bounds: { start, end } };
}

const shiftAnalyticsService = {
  async getWorkloadHeatmap(establishment, query) {
    const { options, bounds } = await commonOptions(establishment, query);
    const [incomingRows, categories] = await Promise.all([
      repository.getIncomingRows(establishment.id, bounds),
      productRepository.listMenuCategories(establishment.id),
    ]);
    const rows = math.buildShiftWorkloadHeatmapRows(incomingRows, { ...options, categoryId: query.categoryId || '' });
    return { filterOptions: { menuCategories: categories }, dataQuality: { warnings: [] }, rows };
  },

  async getStaffingWorkload(establishment, query) {
    const { options, bounds } = await commonOptions(establishment, query);
    const [staffingRows, incomingRows] = await Promise.all([
      repository.getStaffingCoverageRows(establishment.id, bounds, options.timeZone),
      repository.getIncomingRows(establishment.id, bounds),
    ]);
    const buckets = math.buildShiftStaffingWorkloadBuckets(staffingRows, incomingRows, options);
    return { filterOptions: {}, dataQuality: { warnings: [] }, buckets };
  },

  async getPileUp(establishment, query) {
    const { options, bounds } = await commonOptions(establishment, query);
    const [queueRows, categories] = await Promise.all([
      repository.getQueueObservationRows(
        establishment.id,
        bounds,
        options.timeZone,
        query.categoryId || '',
      ),
      productRepository.listMenuCategories(establishment.id),
    ]);
    const points = math.buildShiftPileUpPoints(queueRows, { ...options, categoryId: query.categoryId || '' });
    return { filterOptions: { menuCategories: categories }, dataQuality: { warnings: [] }, points };
  },

  async getDayOfWeek(establishment, query) {
    const { options, bounds } = await commonOptions(establishment, query);
    const [completedRows, categories] = await Promise.all([
      repository.getCompletedRows(establishment.id, bounds),
      productRepository.listMenuCategories(establishment.id),
    ]);
    const items = math.buildShiftDayOfWeekItems(completedRows, { ...options, weekday: query.weekday, categoryId: query.categoryId || '' });
    return { filterOptions: { menuCategories: categories }, dataQuality: { warnings: [] }, items };
  },
};

module.exports = shiftAnalyticsService;
