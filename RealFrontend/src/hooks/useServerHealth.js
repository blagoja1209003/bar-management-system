import {
  useEffect,
  useState,
} from 'react';

import { checkServerHealth } from '../api/health';

const HEALTH_CHECK_INTERVAL_MS = 10_000;
const HEALTH_CHECK_TIMEOUT_MS = 5_000;

export function useServerHealth() {
  const [connectionState, setConnectionState] =
    useState('checking');

  useEffect(() => {
    let isCancelled = false;
    let nextCheckTimer = null;
    let activeController = null;

    function scheduleNextCheck() {
      window.clearTimeout(nextCheckTimer);

      nextCheckTimer = window.setTimeout(
        runHealthCheck,
        HEALTH_CHECK_INTERVAL_MS,
      );
    }

    async function runHealthCheck() {
      window.clearTimeout(nextCheckTimer);

      if (!window.navigator.onLine) {
        setConnectionState('disconnected');
        scheduleNextCheck();
        return;
      }

      activeController?.abort();

      const controller = new AbortController();
      activeController = controller;

      const requestTimeout = window.setTimeout(
        () => controller.abort(),
        HEALTH_CHECK_TIMEOUT_MS,
      );

      try {
        const isHealthy = await checkServerHealth({
          signal: controller.signal,
        });

        if (!isCancelled) {
          setConnectionState(
            isHealthy
              ? 'connected'
              : 'disconnected',
          );
        }
      } catch {
        if (!isCancelled) {
          setConnectionState('disconnected');
        }
      } finally {
        window.clearTimeout(requestTimeout);

        if (activeController === controller) {
          activeController = null;
        }

        if (!isCancelled) {
          scheduleNextCheck();
        }
      }
    }

    function handleOffline() {
      activeController?.abort();
      setConnectionState('disconnected');
    }

    function handleOnline() {
      runHealthCheck();
    }

    runHealthCheck();

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      isCancelled = true;
      window.clearTimeout(nextCheckTimer);
      activeController?.abort();
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  return connectionState;
}
