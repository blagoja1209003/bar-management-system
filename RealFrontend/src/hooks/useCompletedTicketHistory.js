import { useCallback, useEffect, useState } from 'react';

import { loadCompletedTicketHistory } from '../api/managementLive';

export function useCompletedTicketHistory({
  isOpen,
  filters,
  refreshToken,
}) {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const {
    datePreset,
    employeeId,
    fromDate,
    page,
    pageSize,
    stationId,
    toDate,
  } = filters;

  const load = useCallback(async () => {
    if (!isOpen) {
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const activePeriodFilters =
        fromDate && toDate
          ? { fromDate, toDate }
          : { datePreset };
      const result = await loadCompletedTicketHistory({
        ...activePeriodFilters,
        employeeId,
        page,
        pageSize,
        stationId,
      });
      setData(result);
    } catch (loadError) {
      setData(null);
      setError(loadError.message);
    } finally {
      setIsLoading(false);
    }
  }, [
    datePreset,
    employeeId,
    fromDate,
    isOpen,
    page,
    pageSize,
    stationId,
    toDate,
  ]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const loadTimer = window.setTimeout(() => {
      load();
    }, 0);

    return () => {
      window.clearTimeout(loadTimer);
    };
  }, [isOpen, load, refreshToken]);

  return {
    data,
    isLoading,
    error,
    retry: load,
  };
}
