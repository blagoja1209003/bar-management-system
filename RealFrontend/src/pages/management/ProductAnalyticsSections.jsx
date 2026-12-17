import { useState, useMemo } from 'react';

import {
  loadProductRanking,
  loadProductPareto,
  loadProductSalesTrends,
  loadProductTimeHeatmap,
  loadTicketTimeDeviation,
  loadVolumeSpeedMatrix,
} from '../../api/analytics';
import { AnalyticsDateRangeFilter } from '../../components/ui/analytics/AnalyticsDateRangeFilter';
import {
  AnalyticsRequestState,
  DataQualityNotice,
} from '../../components/ui/analytics/AnalyticsChartCard';
import {
  AnalyticsFilterBar,
  NumberFilter,
  SelectFilter,
} from '../../components/ui/analytics/ProductAnalyticsFilters';
import { MultiSelect } from '../../components/ui/analytics/MultiSelect';
import { ProductRankingGraph } from '../../components/ui/analytics/products/ProductRankingGraph';
import { ProductParetoGraph } from '../../components/ui/analytics/products/ProductParetoGraph';
import { ProductTimeHeatmapGraph } from '../../components/ui/analytics/products/ProductTimeHeatmapGraph';
import { SalesTrendsGraph } from '../../components/ui/analytics/products/SalesTrendsGraph';
import { TicketTimeDeviationGraph } from '../../components/ui/analytics/products/TicketTimeDeviationGraph';
import { VolumeSpeedMatrixGraph } from '../../components/ui/analytics/products/VolumeSpeedMatrixGraph';
import { useAnalyticsQuery } from '../../hooks/useAnalyticsQuery';

function ProductAnalyticsSection({
  query,
  filterForm,
  isEmpty,
  emptyMessage,
  loadingMessage,
  children,
}) {
  const hasResponse = Boolean(query.response);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {hasResponse && filterForm}

      {hasResponse && (
        <DataQualityNotice
          warnings={query.response.dataQuality?.warnings}
        />
      )}

      <div className="min-h-0 flex-1">
        <AnalyticsRequestState
          isLoading={query.isLoading}
          error={query.error}
          empty={!query.isLoading && !query.error && isEmpty}
          loadingMessage={loadingMessage}
          emptyMessage={emptyMessage}
          onRetry={query.retry}
        />

        {!query.isLoading && !query.error && !isEmpty && children}
      </div>
    </div>
  );
}

function toRankingChartData(items) {
  return items
    .map((item) => ({
      product: item.productName,
      completedUnits: item.completedUnits,
    }))
    .sort(
      (firstProduct, secondProduct) =>
        secondProduct.completedUnits - firstProduct.completedUnits,
    );
}

function toSalesTrendChartData(series) {
  return series.map((productSeries) => ({
    id: productSeries.productName,
    color: productSeries.color,
    data: productSeries.points.map((point) => ({
      x: point.bucketLabel,
      y: point.completedUnits,
    })),
  }));
}

function toHeatmapChartData(rows) {
  return rows.map((row) => ({
    id: row.productName,
    data: row.days.map((day) => ({
      x: day.weekday,
      y: day.averageCompletedUnits,
    })),
  }));
}

function toTicketTimeChartData(
  items,
  overallAverageMinutes,
  thresholdMinutes,
) {
  return items.map((item) => ({
    employee: item.employeeName,
    averageMinutes: item.averageMinutes,
    relevantTicketCount: item.relevantTicketCount,
    isAboveThreshold:
      item.averageMinutes >=
      overallAverageMinutes + Number(thresholdMinutes),
  }));
}

function toVolumeSpeedChartData(series) {
  return series.map((categorySeries) => ({
    id: categorySeries.categoryName,
    data: categorySeries.products.map((product) => ({
      x: product.completedUnits,
      y: product.unitsPerMinute,
      ...product,
    })),
  }));
}

function toParetoChartData(items) {
  return items.map((item) => ({
    id: item.id,
    label: item.label,
    completedUnits: item.completedUnits,
    cumulativePercentage: item.cumulativePercentage,
    isOther: item.isOther ?? false,
  }));
}

function updateDraftPeriod(setDraftFilters, periodFilters) {
  setDraftFilters((currentFilters) => ({
    ...currentFilters,
    ...periodFilters,
  }));
}

export function ProductRankingSection({
  filters,
  onApplyFilters,
}) {
  const [draftFilters, setDraftFilters] = useState(filters);
  const query = useAnalyticsQuery(loadProductRanking, filters);
  const filterOptions = query.response?.filterOptions;

  function handleChange(event) {
    const { name, value } = event.target;

    setDraftFilters((currentFilters) => ({
      ...currentFilters,
      [name]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onApplyFilters({ ...draftFilters });
  }

  const data = query.response
    ? toRankingChartData(query.response.items)
    : [];

  const filterForm = filterOptions ? (
    <AnalyticsFilterBar
      onSubmit={handleSubmit}
      isLoading={query.isLoading}
    >
      <AnalyticsDateRangeFilter
        draftFilters={draftFilters}
        onPeriodChange={(periodFilters) =>
          updateDraftPeriod(setDraftFilters, periodFilters)
        }
        options={filterOptions.datePresets}
      />

      <SelectFilter
        label="Menu category"
        name="categoryId"
        value={draftFilters.categoryId}
        onChange={handleChange}
        options={filterOptions.menuCategories}
        includeAllOption
        allOptionLabel="All categories"
      />

      <NumberFilter
        label="Top products"
        name="topN"
        value={draftFilters.topN}
        onChange={handleChange}
        min="1"
        max="50"
        step="1"
      />
    </AnalyticsFilterBar>
  ) : null;

  return (
    <ProductAnalyticsSection
      query={query}
      filterForm={filterForm}
      isEmpty={
        data.length === 0 ||
        data.every(
          (product) => product.completedUnits === 0,
        )
      }
      emptyMessage="No completed product units match these filters."
      loadingMessage="Loading product ranking..."
    >
      <ProductRankingGraph data={data} />
    </ProductAnalyticsSection>
  );
}

export function SalesTrendsSection({
  filters,
  onApplyFilters,
}) {
  const [draftFilters, setDraftFilters] = useState(filters);
  const query = useAnalyticsQuery(loadProductSalesTrends, filters);
  const filterOptions = query.response?.filterOptions;

  function handleProductsChange(productIds) {
    setDraftFilters((currentFilters) => ({
      ...currentFilters,
      productIds,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onApplyFilters({
      ...draftFilters,
      productIds: [...draftFilters.productIds],
    });
  }

  const data = query.response
    ? toSalesTrendChartData(query.response.series)
    : [];

  const filterForm = filterOptions ? (
    <AnalyticsFilterBar
      onSubmit={handleSubmit}
      isLoading={query.isLoading}
    >
      <AnalyticsDateRangeFilter
        draftFilters={draftFilters}
        onPeriodChange={(periodFilters) =>
          updateDraftPeriod(setDraftFilters, periodFilters)
        }
        options={filterOptions.datePresets}
      />

      <MultiSelect
        options={filterOptions.products}
        selectedIds={draftFilters.productIds}
        onChange={handleProductsChange}
        maximumSelected={filterOptions.maximumSelectedProducts}
        label="Products"
        placeholder="Search products..."
      />
    </AnalyticsFilterBar>
  ) : null;

  return (
    <ProductAnalyticsSection
      query={query}
      filterForm={filterForm}
      isEmpty={data.length === 0}
      emptyMessage="No sales trend data matches these filters."
      loadingMessage="Loading sales trends..."
    >
      <SalesTrendsGraph data={data} />
    </ProductAnalyticsSection>
  );
}

export function ProductTimeHeatmapSection({
  filters,
  onApplyFilters,
}) {
  const [draftFilters, setDraftFilters] = useState(filters);
  const query = useAnalyticsQuery(loadProductTimeHeatmap, filters);
  const filterOptions = query.response?.filterOptions;

  function handleProductsChange(productIds) {
    setDraftFilters((currentFilters) => ({
      ...currentFilters,
      productIds,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onApplyFilters({
      ...draftFilters,
      productIds: [...draftFilters.productIds],
    });
  }

  const data = query.response
    ? toHeatmapChartData(query.response.rows)
    : [];

  const filterForm = filterOptions ? (
    <AnalyticsFilterBar
      onSubmit={handleSubmit}
      isLoading={query.isLoading}
    >
      <AnalyticsDateRangeFilter
        draftFilters={draftFilters}
        onPeriodChange={(periodFilters) =>
          updateDraftPeriod(setDraftFilters, periodFilters)
        }
        options={filterOptions.datePresets}
      />

      <MultiSelect
        options={filterOptions.products}
        selectedIds={draftFilters.productIds}
        onChange={handleProductsChange}
        maximumSelected={filterOptions.maximumSelectedProducts}
        label="Products"
        placeholder="Search products..."
      />
    </AnalyticsFilterBar>
  ) : null;

  return (
    <ProductAnalyticsSection
      query={query}
      filterForm={filterForm}
      isEmpty={data.length === 0}
      emptyMessage="No weekday demand data matches these filters."
      loadingMessage="Loading the product/time heatmap..."
    >
      <ProductTimeHeatmapGraph data={data} />
    </ProductAnalyticsSection>
  );
}

export function TicketTimeDeviationSection({
  filters,
  onApplyFilters,
}) {
  const [draftFilters, setDraftFilters] = useState(filters);
  const requestFilters = useMemo(
    () => ({
      datePreset: filters.datePreset,
      fromDate: filters.fromDate,
      toDate: filters.toDate,
      productId: filters.productId,
    }),
    [
      filters.datePreset,
      filters.fromDate,
      filters.toDate,
      filters.productId,
    ],
  );

  const query = useAnalyticsQuery(
    loadTicketTimeDeviation,
    requestFilters,
  );
  const filterOptions = query.response?.filterOptions;

  function handleChange(event) {
    const { name, value } = event.target;

    setDraftFilters((currentFilters) => ({
      ...currentFilters,
      [name]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onApplyFilters({ ...draftFilters });
  }

  const data = query.response
    ? toTicketTimeChartData(
        query.response.items,
        query.response.overallAverageMinutes,
        filters.thresholdMinutes,
      )
    : [];

  const filterForm = filterOptions ? (
    <AnalyticsFilterBar
      onSubmit={handleSubmit}
      isLoading={query.isLoading}
    >
      <AnalyticsDateRangeFilter
        draftFilters={draftFilters}
        onPeriodChange={(periodFilters) =>
          updateDraftPeriod(setDraftFilters, periodFilters)
        }
        options={filterOptions.datePresets}
      />

      <SelectFilter
        label="Product"
        name="productId"
        value={draftFilters.productId}
        onChange={handleChange}
        options={filterOptions.products}
      />

      <NumberFilter
        label="Red threshold (minutes)"
        name="thresholdMinutes"
        value={draftFilters.thresholdMinutes}
        onChange={handleChange}
        min="0"
        max="30"
        step="0.5"
      />
    </AnalyticsFilterBar>
  ) : null;

  return (
    <ProductAnalyticsSection
      query={query}
      filterForm={filterForm}
      isEmpty={data.length === 0}
      emptyMessage="No employee has enough relevant tickets for this view."
      loadingMessage="Loading ticket-time deviation..."
    >
      <TicketTimeDeviationGraph
        data={data}
        productName={query.response?.product.name}
        overallAverageMinutes={query.response?.overallAverageMinutes}
        thresholdMinutes={filters.thresholdMinutes}
      />
    </ProductAnalyticsSection>
  );
}

export function VolumeSpeedMatrixSection({
  filters,
  onApplyFilters,
}) {
  const [draftFilters, setDraftFilters] = useState(filters);
  const query = useAnalyticsQuery(loadVolumeSpeedMatrix, filters);
  const filterOptions = query.response?.filterOptions;

  function handleSubmit(event) {
    event.preventDefault();
    onApplyFilters({ ...draftFilters });
  }

  const data = query.response
    ? toVolumeSpeedChartData(query.response.series)
    : [];
  const pointCount = data.reduce(
    (total, series) => total + series.data.length,
    0,
  );

  const filterForm = filterOptions ? (
    <AnalyticsFilterBar
      onSubmit={handleSubmit}
      isLoading={query.isLoading}
    >
      <AnalyticsDateRangeFilter
        draftFilters={draftFilters}
        onPeriodChange={(periodFilters) =>
          updateDraftPeriod(setDraftFilters, periodFilters)
        }
        options={filterOptions.datePresets}
      />
    </AnalyticsFilterBar>
  ) : null;

  return (
    <ProductAnalyticsSection
      query={query}
      filterForm={filterForm}
      isEmpty={
        pointCount === 0 ||
        data.every((series) =>
          series.data.every(
            (product) => product.completedUnits === 0,
          ),
        )
      }
      emptyMessage="No product volume or speed data matches this period."
      loadingMessage="Loading the volume versus speed matrix..."
    >
      <VolumeSpeedMatrixGraph data={data} />
    </ProductAnalyticsSection>
  );
}

export function ProductParetoSection({
  filters,
  onApplyFilters,
}) {
  const [draftFilters, setDraftFilters] = useState(filters);
  const query = useAnalyticsQuery(loadProductPareto, filters);
  const filterOptions = query.response?.filterOptions;

  function handleChange(event) {
    const { name, value } = event.target;

    setDraftFilters((currentFilters) => ({
      ...currentFilters,
      [name]: value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onApplyFilters({ ...draftFilters });
  }

  const data = query.response
    ? toParetoChartData(query.response.items)
    : [];

  const filterForm = filterOptions ? (
    <AnalyticsFilterBar
      onSubmit={handleSubmit}
      isLoading={query.isLoading}
    >
      <AnalyticsDateRangeFilter
        draftFilters={draftFilters}
        onPeriodChange={(periodFilters) =>
          updateDraftPeriod(setDraftFilters, periodFilters)
        }
        options={filterOptions.datePresets}
      />

      <SelectFilter
        label="Group bars by"
        name="groupBy"
        value={draftFilters.groupBy}
        onChange={handleChange}
        options={filterOptions.paretoGroupings}
      />
    </AnalyticsFilterBar>
  ) : null;

  return (
    <ProductAnalyticsSection
      query={query}
      filterForm={filterForm}
      isEmpty={data.length === 0}
      emptyMessage="No completed items match this Pareto period."
      loadingMessage="Loading Product Pareto analysis..."
    >
      <ProductParetoGraph
        data={data}
        groupBy={filters.groupBy}
      />
    </ProductAnalyticsSection>
  );
}
