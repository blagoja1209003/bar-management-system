import { useCallback, useEffect, useState } from 'react';

import { loadTicketHistoryFilterOptions } from '../api/managementLive';

export function useTicketHistoryFilterOptions(isOpen) {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!isOpen) {
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      setData(await loadTicketHistoryFilterOptions());
    } catch (loadError) {
      setData(null);
      setError(loadError.message);
    } finally {
      setIsLoading(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const loadTimer = window.setTimeout(load, 0);

    return () => {
      window.clearTimeout(loadTimer);
    };
  }, [isOpen, load]);

  return {
    data,
    isLoading,
    error,
    retry: load,
  };
}
