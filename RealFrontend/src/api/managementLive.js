import {
  apiRequest,
  buildApiUrl,
} from './http';

const MANAGEMENT_BASE_PATH = '/api/management';

const backendDatePresets = {
  'current-business-day': 'current-businessday',
};

export function loadManagementLiveView() {
  return apiRequest(
    `${MANAGEMENT_BASE_PATH}/live-view`,
  );
}

export function subscribeToManagementLiveEvents({
  onChanged,
  onConnectionChange,
  onError,
}) {
  const eventSource = new EventSource(
    buildApiUrl(
      `${MANAGEMENT_BASE_PATH}/live-view/events`,
    ),
    {
      withCredentials: true,
    },
  );

  function handleOpen() {
    onConnectionChange?.(true);
  }

  function handleOperationsChanged(event) {
    try {
      onChanged?.(JSON.parse(event.data));
    } catch (error) {
      onError?.(
        new Error(
          'Could not read a live management update.',
          { cause: error },
        ),
      );
    }
  }

  function handleConnectionError() {
    onConnectionChange?.(false);
  }

  eventSource.addEventListener('open', handleOpen);
  eventSource.addEventListener(
    'operations-changed',
    handleOperationsChanged,
  );
  eventSource.addEventListener(
    'error',
    handleConnectionError,
  );

  return () => {
    eventSource.removeEventListener('open', handleOpen);
    eventSource.removeEventListener(
      'operations-changed',
      handleOperationsChanged,
    );
    eventSource.removeEventListener(
      'error',
      handleConnectionError,
    );

    eventSource.close();
    onConnectionChange?.(false);
  };
}

export function loadTicketHistoryFilterOptions() {
  return apiRequest(
    `${MANAGEMENT_BASE_PATH}/ticket-history/options`,
  );
}

export function loadCompletedTicketHistory(filters = {}) {
  const query = new URLSearchParams();

  if (filters.fromDate && filters.toDate) {
    query.set('fromDate', filters.fromDate);
    query.set('toDate', filters.toDate);
  } else if (filters.datePreset) {
    query.set(
      'datePreset',
      backendDatePresets[filters.datePreset] ??
        filters.datePreset,
    );
  }

  if (
    filters.stationId &&
    filters.stationId !== 'all'
  ) {
    query.set('stationId', filters.stationId);
  }

  if (
    filters.employeeId &&
    filters.employeeId !== 'all'
  ) {
    query.set('employeeId', filters.employeeId);
  }

  query.set('page', String(filters.page ?? 1));
  query.set('pageSize', String(filters.pageSize ?? 10));

  return apiRequest(
    `${MANAGEMENT_BASE_PATH}/ticket-history?${query.toString()}`,
  );
}
