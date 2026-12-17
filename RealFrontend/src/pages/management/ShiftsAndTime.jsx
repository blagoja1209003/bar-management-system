import { useState } from 'react';
import { useParams } from 'react-router-dom';

import { AnalyticsPageFrame } from './AnalyticsPageFrame';
import {
  DayOfWeekSection,
  PileUpAnalysisSection,
  StaffingWorkloadSection,
  WorkloadHeatmapSection,
} from './ShiftTimeAnalyticsSections';

const shiftSubtypes = [
  {
    id: 'demand-heatmap',
    label: 'Workload heatmap',
  },
  {
    id: 'demand-staffing',
    label: 'Employees & workload',
  },
  {
    id: 'queue-over-time',
    label: 'Pile-up analysis',
  },
  {
    id: 'day-of-week',
    label: 'Day-of-week analysis',
  },
];

const shiftGraphComponents = {
  'demand-heatmap': WorkloadHeatmapSection,
  'demand-staffing': StaffingWorkloadSection,
  'queue-over-time': PileUpAnalysisSection,
  'day-of-week': DayOfWeekSection,
};

function createPeriodFilters({ allowToday = true } = {}) {
  return {
    datePreset: allowToday ? 'last-7-days' : 'last-30-days',
    fromDate: '',
    toDate: '',
  };
}

function createInitialFilters() {
  return {
    'demand-heatmap': {
      ...createPeriodFilters(),
      categoryId: '',
    },
    'demand-staffing': {
      ...createPeriodFilters(),
    },
    'queue-over-time': {
      ...createPeriodFilters(),
      categoryId: '',
    },
    'day-of-week': {
      ...createPeriodFilters({ allowToday: false }),
      weekday: 'Monday',
      categoryId: '',
    },
  };
}

export function ShiftsAndTime() {
  const { graphType } = useParams();
  const [filtersByGraph, setFiltersByGraph] =
    useState(createInitialFilters);

  const SelectedGraph = shiftGraphComponents[graphType];
  const selectedFilters = filtersByGraph[graphType];

  function handleApplyFilters(nextFilters) {
    setFiltersByGraph((currentFilters) => ({
      ...currentFilters,
      [graphType]: nextFilters,
    }));
  }

  return (
    <AnalyticsPageFrame
      basePath="/management/shifts-and-time"
      title="Shift and time analytics"
      subtypes={shiftSubtypes}
    >
      {SelectedGraph && selectedFilters ? (
        <SelectedGraph
          filters={selectedFilters}
          onApplyFilters={handleApplyFilters}
        />
      ) : (
        <p role="alert">Graph not found.</p>
      )}
    </AnalyticsPageFrame>
  );
}
