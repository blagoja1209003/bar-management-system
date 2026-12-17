import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { loadMenuItems } from '../../api/catalog';
import { loadEmployees } from '../../api/employees';
import { AnalyticsPageFrame } from './AnalyticsPageFrame';
import { DismissibleNotice } from '../../components/ui/DismissibleNotice';
import {
  EmployeeCompletionTimeTrendSection,
  EmployeeDashboardSection,
  EmployeeInactivityQueueSection,
  EmployeeSpeedThroughputSection,
  EmployeeTicketTimeDistributionSection,
} from './EmployeeAnalyticsSections';

const employeeSubtypes = [
  {
    id: 'employee-dashboard',
    label: 'Employee dashboard',
  },
  {
    id: 'speed-vs-throughput',
    label: 'Speed vs throughput',
  },
  {
    id: 'inactivity-vs-queue',
    label: 'Inactivity vs queue',
  },
  {
    id: 'ticket-time-distribution',
    label: 'Ticket-time distribution',
  },
  {
    id: 'completion-time-trend',
    label: 'Completion-time trend',
  },
];

const employeeGraphComponents = {
  'employee-dashboard': EmployeeDashboardSection,
  'speed-vs-throughput': EmployeeSpeedThroughputSection,
  'inactivity-vs-queue': EmployeeInactivityQueueSection,
  'ticket-time-distribution': EmployeeTicketTimeDistributionSection,
  'completion-time-trend': EmployeeCompletionTimeTrendSection,
};

function createDateFilters(datePreset) {
  return {
    datePreset,
    fromDate: '',
    toDate: '',
  };
}

function createInitialFilters(
  availableEmployees,
  availableProducts,
) {
  const employeeIds = availableEmployees.map(
    (employee) => employee.id,
  );

  const productIds = availableProducts.map(
    (product) => product.id,
  );

  return {
    'employee-dashboard': {
      ...createDateFilters('last-30-days'),
      employeeId: employeeIds[0],
    },
    'speed-vs-throughput': {
      ...createDateFilters('last-30-days'),
    },
    'inactivity-vs-queue': {
      ...createDateFilters('last-30-days'),
    },
    'ticket-time-distribution': {
      ...createDateFilters('last-30-days'),
      employeeIds: employeeIds.slice(0, 6),
    },
    'completion-time-trend': {
      ...createDateFilters('last-7-days'),
      productId: productIds[0] ?? '',
      employeeIds: employeeIds.slice(0, 4),
    },
  };
}

export function Employees() {
  const { graphType } = useParams();
  const [filtersByGraph, setFiltersByGraph] =
    useState(null);

  const [catalogError, setCatalogError] =
    useState('');

  const [isLoadingCatalog, setIsLoadingCatalog] =
    useState(true);

  useEffect(() => {
    let isCancelled = false;

    async function loadAnalyticsCatalogs() {
      setIsLoadingCatalog(true);
      setCatalogError('');

      try {
        const [employeeResponse, availableProducts] =
          await Promise.all([
            loadEmployees({ take: 100 }),
            loadMenuItems({ activeOnly: true }),
          ]);

        if (isCancelled) {
          return;
        }

        const activeEmployees =
          employeeResponse.employees.filter(
            (employee) =>
              employee.status === 'ACTIVE',
          );

        if (activeEmployees.length === 0) {
          setCatalogError(
            'Create at least one active employee before opening employee analytics.',
          );
          return;
        }

        setFiltersByGraph(
          createInitialFilters(
            activeEmployees,
            availableProducts,
          ),
        );
      } catch (error) {
        if (!isCancelled) {
          setCatalogError(error.message);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingCatalog(false);
        }
      }
    }

    loadAnalyticsCatalogs();

    return () => {
      isCancelled = true;
    };
  }, []);

  if (isLoadingCatalog) {
    return (
      <AnalyticsPageFrame
        basePath="/management/employees"
        title="Employee analytics"
        subtypes={employeeSubtypes}
      >
        <p>Loading employee options...</p>
      </AnalyticsPageFrame>
    );
  }

  if (catalogError) {
    return (
      <AnalyticsPageFrame
        basePath="/management/employees"
        title="Employee analytics"
        subtypes={employeeSubtypes}
      >
        <div>
          <p className="mb-3">Employee options are unavailable. Reload the page to try again.</p>
          <DismissibleNotice appearance="dark">{catalogError}</DismissibleNotice>
        </div>
      </AnalyticsPageFrame>
    );
  }

  const SelectedGraph =
    employeeGraphComponents[graphType];
  const selectedFilters =
    filtersByGraph?.[graphType];

  if (
    graphType === 'completion-time-trend' &&
    selectedFilters &&
    !selectedFilters.productId
  ) {
    return (
      <AnalyticsPageFrame
        basePath="/management/employees"
        title="Employee analytics"
        subtypes={employeeSubtypes}
      >
        <p role="alert">
          Create at least one active menu item before opening the completion-time trend.
        </p>
      </AnalyticsPageFrame>
    );
  }

  function handleApplyFilters(nextFilters) {
    setFiltersByGraph((currentFilters) => ({
      ...currentFilters,
      [graphType]: nextFilters,
    }));
  }

  return (
    <AnalyticsPageFrame
      basePath="/management/employees"
      title="Employee analytics"
      subtypes={employeeSubtypes}
    >
      {SelectedGraph && selectedFilters ? (
        <SelectedGraph
          filters={selectedFilters}
          onApplyFilters={handleApplyFilters}
        />
      ) : (
        <p role="alert">
          Graph not found.
        </p>
      )}
    </AnalyticsPageFrame>
  );
}
