import { useState } from 'react';

import {
  loadShiftDayOfWeek,
  loadShiftPileUp,
  loadShiftStaffingWorkload,
  loadShiftWorkloadHeatmap,
} from '../../api/analytics';
import {
  AnalyticsRequestState,
  DataQualityNotice,
} from '../../components/ui/analytics/AnalyticsChartCard';
import { AnalyticsDateRangeFilter } from '../../components/ui/analytics/AnalyticsDateRangeFilter';
import {
  AnalyticsFilterBar,
  SelectFilter,
} from '../../components/ui/analytics/ProductAnalyticsFilters';
import { DayOfWeekGraph } from '../../components/ui/analytics/shifts/DayOfWeekGraph';
import { PileUpGraph } from '../../components/ui/analytics/shifts/PileUpGraph';
import { StaffingWorkloadGraph } from '../../components/ui/analytics/shifts/StaffingWorkloadGraph';
import { WorkloadHeatmapGraph } from '../../components/ui/analytics/shifts/WorkloadHeatmapGraph';
import { useAnalyticsQuery } from '../../hooks/useAnalyticsQuery';

function ShiftTimeAnalyticsSection({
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

function toHeatmapData(rows) {
  return rows.map((row) => ({
    id: row.hourLabel,
    data: row.weekdays.map((weekday) => ({
      x: weekday.weekday,
      y: weekday.averageIncomingUnits,
    })),
  }));
}

function toStaffingWorkloadData(buckets) {
  return {
    staffing: [
      {
        id: 'On-shift employees',
        color: '#a78bfa',
        data: buckets.map((bucket) => ({
          x: bucket.hourLabel,
          y: bucket.averageOnShiftEmployees,
        })),
      },
    ],
    workload: [
      {
        id: 'Incoming item units',
        color: '#34d399',
        data: buckets.map((bucket) => ({
          x: bucket.hourLabel,
          y: bucket.averageIncomingUnits,
        })),
      },
    ],
  };
}

function toPileUpData(points) {
  return [
    {
      id: 'Average waiting item units',
      color: '#f59e0b',
      data: points.map((point) => ({
        x: point.hourLabel,
        y: point.averageWaitingUnits,
      })),
    },
  ];
}

function toDayOfWeekData(items) {
  return items.map((item) => ({
    hour: item.hourLabel,
    averageCompletedUnits: item.averageCompletedUnits,
  }));
}

function useDraftFilterHandlers(initialFilters, onApplyFilters) {
  const [draftFilters, setDraftFilters] = useState(initialFilters);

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

  function handlePeriodChange(periodFilters) {
    setDraftFilters((currentFilters) => ({
      ...currentFilters,
      ...periodFilters,
    }));
  }

  return {
    draftFilters,
    handleChange,
    handlePeriodChange,
    handleSubmit,
  };
}

function CategoryFilter({ draftFilters, onChange, filterOptions }) {
  return (
    <SelectFilter
      label="Menu category"
      name="categoryId"
      value={draftFilters.categoryId}
      onChange={onChange}
      options={filterOptions.menuCategories}
      includeAllOption
      allOptionLabel="All categories"
    />
  );
}

export function WorkloadHeatmapSection({
  filters,
  onApplyFilters,
}) {
  const query = useAnalyticsQuery(loadShiftWorkloadHeatmap, filters);
  const filterOptions = query.response?.filterOptions;
  const { draftFilters, handleChange, handlePeriodChange, handleSubmit } =
    useDraftFilterHandlers(filters, onApplyFilters);
  const data = query.response
    ? toHeatmapData(query.response.rows)
    : [];

  const filterForm = filterOptions ? (
    <AnalyticsFilterBar
      onSubmit={handleSubmit}
      isLoading={query.isLoading}
    >
      <AnalyticsDateRangeFilter
        draftFilters={draftFilters}
        onPeriodChange={handlePeriodChange}
        options={filterOptions.datePresets}
      />
      <CategoryFilter
        draftFilters={draftFilters}
        onChange={handleChange}
        filterOptions={filterOptions}
      />
    </AnalyticsFilterBar>
  ) : null;

  return (
    <ShiftTimeAnalyticsSection
      query={query}
      filterForm={filterForm}
      isEmpty={data.length === 0}
      emptyMessage="No incoming item workload matches these filters."
      loadingMessage="Loading the workload heatmap..."
    >
      <WorkloadHeatmapGraph data={data} />
    </ShiftTimeAnalyticsSection>
  );
}

export function StaffingWorkloadSection({
  filters,
  onApplyFilters,
}) {
  const query = useAnalyticsQuery(loadShiftStaffingWorkload, filters);
  const filterOptions = query.response?.filterOptions;
  const { draftFilters, handlePeriodChange, handleSubmit } =
    useDraftFilterHandlers(filters, onApplyFilters);
  const data = query.response
    ? toStaffingWorkloadData(query.response.buckets)
    : { staffing: [], workload: [] };

  const filterForm = filterOptions ? (
    <AnalyticsFilterBar
      onSubmit={handleSubmit}
      isLoading={query.isLoading}
    >
      <AnalyticsDateRangeFilter
        draftFilters={draftFilters}
        onPeriodChange={handlePeriodChange}
        options={filterOptions.datePresets}
      />
    </AnalyticsFilterBar>
  ) : null;

  return (
    <ShiftTimeAnalyticsSection
      query={query}
      filterForm={filterForm}
      isEmpty={data.staffing.length === 0 || data.workload.length === 0}
      emptyMessage="No staffing or workload observations match this period."
      loadingMessage="Loading staffing and workload..."
    >
      <div className="h-full min-h-0">
        <StaffingWorkloadGraph
          staffingData={data.staffing}
          workloadData={data.workload}
        />
      </div>
    </ShiftTimeAnalyticsSection>
  );
}

export function PileUpAnalysisSection({
  filters,
  onApplyFilters,
}) {
  const query = useAnalyticsQuery(loadShiftPileUp, filters);
  const filterOptions = query.response?.filterOptions;
  const { draftFilters, handleChange, handlePeriodChange, handleSubmit } =
    useDraftFilterHandlers(filters, onApplyFilters);
  const data = query.response
    ? toPileUpData(query.response.points)
    : [];

  const filterForm = filterOptions ? (
    <AnalyticsFilterBar
      onSubmit={handleSubmit}
      isLoading={query.isLoading}
    >
      <AnalyticsDateRangeFilter
        draftFilters={draftFilters}
        onPeriodChange={handlePeriodChange}
        options={filterOptions.datePresets}
      />
      <CategoryFilter
        draftFilters={draftFilters}
        onChange={handleChange}
        filterOptions={filterOptions}
      />
    </AnalyticsFilterBar>
  ) : null;

  return (
    <ShiftTimeAnalyticsSection
      query={query}
      filterForm={filterForm}
      isEmpty={data.length === 0}
      emptyMessage="No queue observations match these filters."
      loadingMessage="Loading pile-up analysis..."
    >
      <PileUpGraph data={data} />
    </ShiftTimeAnalyticsSection>
  );
}

export function DayOfWeekSection({
  filters,
  onApplyFilters,
}) {
  const query = useAnalyticsQuery(loadShiftDayOfWeek, filters);
  const filterOptions = query.response?.filterOptions;
  const { draftFilters, handleChange, handlePeriodChange, handleSubmit } =
    useDraftFilterHandlers(filters, onApplyFilters);
  const data = query.response
    ? toDayOfWeekData(query.response.items)
    : [];

  const filterForm = filterOptions ? (
    <AnalyticsFilterBar
      onSubmit={handleSubmit}
      isLoading={query.isLoading}
    >
      <AnalyticsDateRangeFilter
        draftFilters={draftFilters}
        onPeriodChange={handlePeriodChange}
        options={filterOptions.datePresets}
        allowToday={false}
      />
      <SelectFilter
        label="Business weekday"
        name="weekday"
        value={draftFilters.weekday}
        onChange={handleChange}
        options={filterOptions.weekdays}
      />
      <CategoryFilter
        draftFilters={draftFilters}
        onChange={handleChange}
        filterOptions={filterOptions}
      />
    </AnalyticsFilterBar>
  ) : null;

  return (
    <ShiftTimeAnalyticsSection
      query={query}
      filterForm={filterForm}
      isEmpty={data.length === 0 || data.every((item)=>item.averageCompletedUnits === 0)}
      emptyMessage="No completed items match this weekday and period."
      loadingMessage="Loading day-of-week analysis..."
    >
      <DayOfWeekGraph
        data={data}
        weekday={filters.weekday}
      />
    </ShiftTimeAnalyticsSection>
  );
}
