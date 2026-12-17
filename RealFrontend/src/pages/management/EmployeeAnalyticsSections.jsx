import { useState } from 'react';

import {
  loadEmployeeCompletionTimeTrend,
  loadEmployeeDashboard,
  loadEmployeeInactivityQueue,
  loadEmployeeSpeedThroughput,
  loadEmployeeTicketTimeDistribution,
} from '../../api/analytics';
import {
  AnalyticsRequestState,
  DataQualityNotice,
} from '../../components/ui/analytics/AnalyticsChartCard';
import { MultiSelect } from '../../components/ui/analytics/MultiSelect';
import { EmployeeCompletionTimeTrendGraph } from '../../components/ui/analytics/employees/EmployeeCompletionTimeTrendGraph';
import { EmployeeDashboard } from '../../components/ui/analytics/employees/EmployeeDashboard';
import { EmployeeInactivityQueueGraph } from '../../components/ui/analytics/employees/EmployeeInactivityQueueGraph';
import { EmployeeSpeedThroughputGraph } from '../../components/ui/analytics/employees/EmployeeSpeedThroughputGraph';
import { EmployeeTicketTimeDistributionGraph } from '../../components/ui/analytics/employees/EmployeeTicketTimeDistributionGraph';
import {
  AnalyticsFilterBar,
  SelectFilter,
} from '../../components/ui/analytics/ProductAnalyticsFilters';
import { AnalyticsDateRangeFilter } from '../../components/ui/analytics/AnalyticsDateRangeFilter';
import { useAnalyticsQuery } from '../../hooks/useAnalyticsQuery';

function EmployeeAnalyticsSection({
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

function toSpeedThroughputData(items) {
  return items.map((item) => ({
    id: item.employeeName,
    color: item.color,
    data: [
      {
        x: item.finishedTicketsPerHour,
        y: item.medianTicketMinutes,
        ...item,
      },
    ],
  }));
}

function toInactivityQueueData(items) {
  return items.map((item) => ({
    id: item.employeeName,
    color: item.color,
    data: [
      {
        x: item.averageQueueLength,
        y: item.inactiveQueueTimePercentage,
        ...item,
      },
    ],
  }));
}

function toCompletionTrendData(series) {
  return series.map((employeeSeries) => ({
    id: employeeSeries.employeeName,
    color: employeeSeries.color,
    data: employeeSeries.points.map((point) => ({
      x: point.bucketLabel,
      y: point.medianMinutes,
    })),
  }));
}

function updateDraftPeriod(setDraftFilters, periodFilters) {
  setDraftFilters((currentFilters) => ({
    ...currentFilters,
    ...periodFilters,
  }));
}

export function EmployeeDashboardSection({
  filters,
  onApplyFilters,
}) {
  const [draftFilters, setDraftFilters] = useState(filters);
  const query = useAnalyticsQuery(loadEmployeeDashboard, filters);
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
        label="Employee"
        name="employeeId"
        value={draftFilters.employeeId}
        onChange={handleChange}
        options={filterOptions.employees}
      />
    </AnalyticsFilterBar>
  ) : null;

  const hasDashboard = Boolean(
    query.response?.employee && query.response?.summary,
  );

  return (
    <EmployeeAnalyticsSection
      query={query}
      filterForm={filterForm}
      isEmpty={!hasDashboard}
      emptyMessage="No employee dashboard data matches these filters."
      loadingMessage="Loading the employee dashboard..."
    >
      <EmployeeDashboard
        employee={query.response?.employee}
        summary={query.response?.summary}
        bestItems={query.response?.bestItems}
        worstItems={query.response?.worstItems}
      />
    </EmployeeAnalyticsSection>
  );
}

export function EmployeeSpeedThroughputSection({
  filters,
  onApplyFilters,
}) {
  const [draftFilters, setDraftFilters] = useState(filters);
  const query = useAnalyticsQuery(loadEmployeeSpeedThroughput, filters);
  const filterOptions = query.response?.filterOptions;
  const data = query.response
    ? toSpeedThroughputData(query.response.items)
    : [];

  function handleSubmit(event) {
    event.preventDefault();
    onApplyFilters({ ...draftFilters });
  }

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
    <EmployeeAnalyticsSection
      query={query}
      filterForm={filterForm}
      isEmpty={data.length === 0}
      emptyMessage="No employee speed or throughput data matches this period."
      loadingMessage="Loading employee speed and throughput..."
    >
      <EmployeeSpeedThroughputGraph data={data} />
    </EmployeeAnalyticsSection>
  );
}

export function EmployeeInactivityQueueSection({
  filters,
  onApplyFilters,
}) {
  const [draftFilters, setDraftFilters] = useState(filters);
  const query = useAnalyticsQuery(loadEmployeeInactivityQueue, filters);
  const filterOptions = query.response?.filterOptions;
  const data = query.response
    ? toInactivityQueueData(query.response.items)
    : [];

  function handleSubmit(event) {
    event.preventDefault();
    onApplyFilters({ ...draftFilters });
  }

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
    <EmployeeAnalyticsSection
      query={query}
      filterForm={filterForm}
      isEmpty={data.length === 0}
      emptyMessage="No station inactivity data matches this period."
      loadingMessage="Loading inactivity and queue pressure..."
    >
      <EmployeeInactivityQueueGraph data={data} />
    </EmployeeAnalyticsSection>
  );
}

export function EmployeeTicketTimeDistributionSection({
  filters,
  onApplyFilters,
}) {
  const [draftFilters, setDraftFilters] = useState(filters);
  const query = useAnalyticsQuery(
    loadEmployeeTicketTimeDistribution,
    filters,
  );
  const filterOptions = query.response?.filterOptions;
  const data = query.response?.items ?? [];

  function handleEmployeesChange(employeeIds) {
    setDraftFilters((currentFilters) => ({
      ...currentFilters,
      employeeIds,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onApplyFilters({
      ...draftFilters,
      employeeIds: [...draftFilters.employeeIds],
    });
  }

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
        options={filterOptions.employees}
        selectedIds={draftFilters.employeeIds}
        onChange={handleEmployeesChange}
        maximumSelected={filterOptions.maximumSelectedEmployees}
        label="Employees"
        placeholder="Search employees..."
      />
    </AnalyticsFilterBar>
  ) : null;

  return (
    <EmployeeAnalyticsSection
      query={query}
      filterForm={filterForm}
      isEmpty={data.length === 0}
      emptyMessage="No employee has enough completed tickets for this distribution."
      loadingMessage="Loading ticket-time distributions..."
    >
      <EmployeeTicketTimeDistributionGraph data={data} />
    </EmployeeAnalyticsSection>
  );
}

export function EmployeeCompletionTimeTrendSection({
  filters,
  onApplyFilters,
}) {
  const [draftFilters, setDraftFilters] = useState(filters);
  const query = useAnalyticsQuery(
    loadEmployeeCompletionTimeTrend,
    filters,
  );
  const filterOptions = query.response?.filterOptions;
  const data = query.response
    ? toCompletionTrendData(query.response.series)
    : [];

  const hasTrendObservations = data.some(
    (employeeSeries) =>
      employeeSeries.data.some(
        (point) => point.y !== null,
      ),
  );

  function handleChange(event) {
    const { name, value } = event.target;

    setDraftFilters((currentFilters) => ({
      ...currentFilters,
      [name]: value,
    }));
  }

  function handleEmployeesChange(employeeIds) {
    setDraftFilters((currentFilters) => ({
      ...currentFilters,
      employeeIds,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onApplyFilters({
      ...draftFilters,
      employeeIds: [...draftFilters.employeeIds],
    });
  }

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
        allowToday={false}
      />

      <SelectFilter
        label="Product"
        name="productId"
        value={draftFilters.productId}
        onChange={handleChange}
        options={filterOptions.products}
      />

      <MultiSelect
        options={filterOptions.employees}
        selectedIds={draftFilters.employeeIds}
        onChange={handleEmployeesChange}
        maximumSelected={filterOptions.maximumTrendEmployees}
        label="Employees"
        placeholder="Search employees..."
      />
    </AnalyticsFilterBar>
  ) : null;

  return (
    <EmployeeAnalyticsSection
      query={query}
      filterForm={filterForm}
      isEmpty={!hasTrendObservations}
      emptyMessage="No completion-time trend data matches these filters."
      loadingMessage="Loading employee completion-time trends..."
    >
      <EmployeeCompletionTimeTrendGraph
        data={data}
        productName={query.response?.product.name}
      />
    </EmployeeAnalyticsSection>
  );
}
