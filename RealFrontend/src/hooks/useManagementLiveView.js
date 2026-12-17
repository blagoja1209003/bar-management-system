import { useCallback, useEffect, useState } from 'react';

import {
  loadManagementLiveView,
  subscribeToManagementLiveEvents,
} from '../api/managementLive';

export function useManagementLiveView() {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [requestError, setRequestError] = useState(null);
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState(null);
  const isAccessDenied = requestError?.status === 403;

  const refresh = useCallback(async ({ showLoading = false } = {}) => {
    if (showLoading) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const result = await loadManagementLiveView();
      setData(result);
      setRequestError(null);
    } catch (loadError) {
      setRequestError(loadError);
      // Ako pristapot e odbien, ne gi ostavame starite manager podatoci na ekran.
      if (loadError.status === 403) setData(null);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initialLoadTimer = window.setTimeout(() => {
      refresh({ showLoading: true });
    }, 0);

    return () => {
      window.clearTimeout(initialLoadTimer);
    };
  }, [refresh]);

  useEffect(() => {
    if (isAccessDenied) return;

    const unsubscribe = subscribeToManagementLiveEvents({
      onChanged: (event) => {
        setLastEvent(event);
        refresh();
      },
      onConnectionChange: setIsLiveConnected,
      onError: (subscriptionError) => {
        setRequestError(subscriptionError);
      },
    });

    return unsubscribe;
  }, [refresh, isAccessDenied]);

  return {
    data,
    isLoading,
    isRefreshing,
    error: requestError?.message ?? '',
    isAccessDenied,
    isLiveConnected,
    lastEvent,
    retry: () => refresh({ showLoading: !data }),
  };
}
