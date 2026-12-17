import { normalizeAnalyticsDateFilters } from '../utils/AnalyticsDateRangeFunctions.js';
import { apiRequest } from './http.js';

const ANALYTICS_BASE_PATHS = {
  products: '/api/management/analytics/products',
  employees: '/api/management/analytics/employees',
  shifts: '/api/management/analytics/shifts',
};

const datePresets = [
  { id: 'today', label: 'Today' },
  { id: 'last-7-days', label: 'Last 7 days' },
  { id: 'last-30-days', label: 'Last 30 days' },
];

const weekdays = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

function buildAnalyticsPath(
  basePath,
  endpoint,
  filters = {},
  graphFilterNames = [],
) {
  const normalizedFilters =
    normalizeAnalyticsDateFilters(filters);

  const query = new URLSearchParams();
  const allowedNames = [
    'datePreset',
    'fromDate',
    'toDate',
    ...graphFilterNames,
  ];

  for (const name of allowedNames) {
    const value = normalizedFilters[name];

    if (
      value === undefined ||
      value === null ||
      value === ''
    ) {
      continue;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        query.append(name, String(item));
      }

      continue;
    }

    query.set(name, String(value));
  }

  const queryString = query.toString();
  const path = `${basePath}/${endpoint}`;

  return queryString
    ? `${path}?${queryString}`
    : path;
}

function toNamedFilterOptions(options = []) {
  return options.map((option) => ({
    id:
      option.id ??
      option.productId ??
      option.employeeId,

    name:
      option.name ??
      option.productName ??
      option.employeeName ??
      option.displayName,
  }));
}

function withFilterOptions(
  response,
  {
    allowToday = true,
    additionalOptions = {},
  } = {},
) {
  return {
    ...response,

    filterOptions: {
      ...(response.filterOptions ?? {}),

      datePresets: datePresets
        .filter(
          (preset) =>
            allowToday || preset.id !== 'today',
        )
        .map((preset) => ({ ...preset })),

      ...additionalOptions,
    },
  };
}

function productPath(endpoint, filters, graphFilterNames) {
  return buildAnalyticsPath(
    ANALYTICS_BASE_PATHS.products,
    endpoint,
    filters,
    graphFilterNames,
  );
}

function employeePath(endpoint, filters, graphFilterNames) {
  return buildAnalyticsPath(
    ANALYTICS_BASE_PATHS.employees,
    endpoint,
    filters,
    graphFilterNames,
  );
}

function shiftPath(endpoint, filters, graphFilterNames) {
  return buildAnalyticsPath(
    ANALYTICS_BASE_PATHS.shifts,
    endpoint,
    filters,
    graphFilterNames,
  );
}

export async function loadProductRanking(filters = {}) {
  const response = await apiRequest(
    productPath('ranking', filters, ['categoryId', 'topN']),
  );

  return withFilterOptions(response, {
    additionalOptions: {
      menuCategories:
        response.filterOptions?.menuCategories ?? [],
    },
  });
}

export async function loadProductSalesTrends(filters = {}) {
  const response = await apiRequest(
    productPath('sales-trends', filters, ['productIds']),
  );

  return withFilterOptions(response, {
    additionalOptions: {
      products: toNamedFilterOptions(
        response.filterOptions?.products,
      ),
      maximumSelectedProducts: 5,
    },
  });
}

export async function loadProductTimeHeatmap(filters = {}) {
  const response = await apiRequest(
    productPath('time-heatmap', filters, ['productIds']),
  );

  return withFilterOptions(response, {
    additionalOptions: {
      products: toNamedFilterOptions(
        response.filterOptions?.products,
      ),
      maximumSelectedProducts: 5,
    },
  });
}

export async function loadTicketTimeDeviation(filters = {}) {
  const response = await apiRequest(
    productPath(
      'ticket-time-deviation',
      filters,
      ['productId'],
    ),
  );

  return withFilterOptions(response, {
    additionalOptions: {
      products: toNamedFilterOptions(
        response.filterOptions?.products,
      ),
    },
  });
}

export async function loadVolumeSpeedMatrix(filters = {}) {
  const response = await apiRequest(
    productPath('volume-speed-matrix', filters),
  );

  return withFilterOptions(response);
}

export async function loadProductPareto(filters = {}) {
  const response = await apiRequest(
    productPath('pareto', filters, ['groupBy']),
  );

  return withFilterOptions(response, {
    additionalOptions: {
      paretoGroupings: [
        { id: 'item', label: 'Item by item' },
        { id: 'category', label: 'Category by category' },
      ],
    },
  });
}

export async function loadEmployeeDashboard(filters = {}) {
  const response = await apiRequest(
    employeePath('dashboard', filters, ['employeeId']),
  );

  return withFilterOptions(response, {
    additionalOptions: {
      employees: toNamedFilterOptions(
        response.filterOptions?.employees,
      ),
    },
  });
}

export async function loadEmployeeSpeedThroughput(filters = {}) {
  const response = await apiRequest(
    employeePath('speed-throughput', filters),
  );

  return withFilterOptions(response);
}

export async function loadEmployeeInactivityQueue(filters = {}) {
  const response = await apiRequest(
    employeePath('inactivity-queue', filters),
  );

  return withFilterOptions(response);
}

export async function loadEmployeeTicketTimeDistribution(
  filters = {},
) {
  const response = await apiRequest(
    employeePath(
      'ticket-time-distribution',
      filters,
      ['employeeIds'],
    ),
  );

  return withFilterOptions(response, {
    additionalOptions: {
      employees: toNamedFilterOptions(
        response.filterOptions?.employees,
      ),
      maximumSelectedEmployees: 8,
    },
  });
}

export async function loadEmployeeCompletionTimeTrend(
  filters = {},
) {
  const response = await apiRequest(
    employeePath(
      'completion-time-trend',
      filters,
      ['productId', 'employeeIds'],
    ),
  );

  return withFilterOptions(response, {
    allowToday: false,
    additionalOptions: {
      products: toNamedFilterOptions(
        response.filterOptions?.products,
      ),
      employees: toNamedFilterOptions(
        response.filterOptions?.employees,
      ),
      maximumTrendEmployees: 5,
    },
  });
}

export async function loadShiftWorkloadHeatmap(filters = {}) {
  const response = await apiRequest(
    shiftPath('workload-heatmap', filters, ['categoryId']),
  );

  return withFilterOptions(response, {
    additionalOptions: {
      menuCategories: toNamedFilterOptions(
        response.filterOptions?.menuCategories,
      ),
    },
  });
}

export async function loadShiftStaffingWorkload(filters = {}) {
  const response = await apiRequest(
    shiftPath('staffing-workload', filters),
  );

  return withFilterOptions(response);
}

export async function loadShiftPileUp(filters = {}) {
  const response = await apiRequest(
    shiftPath('pile-up', filters, ['categoryId']),
  );

  return withFilterOptions(response, {
    additionalOptions: {
      menuCategories: toNamedFilterOptions(
        response.filterOptions?.menuCategories,
      ),
    },
  });
}

export async function loadShiftDayOfWeek(filters = {}) {
  const response = await apiRequest(
    shiftPath(
      'day-of-week',
      filters,
      ['weekday', 'categoryId'],
    ),
  );

  return withFilterOptions(response, {
    allowToday: false,
    additionalOptions: {
      menuCategories: toNamedFilterOptions(
        response.filterOptions?.menuCategories,
      ),
      weekdays: weekdays.map((weekday) => ({
        id: weekday,
        label: weekday,
      })),
    },
  });
}
