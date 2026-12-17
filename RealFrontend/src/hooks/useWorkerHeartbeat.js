import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  isTabletNotVerifiedError,
  sendTabletHeartbeat,
} from '../api/tablets';

// Edna minuta ostava prostor za propusten ping pred backend timeoutot od 5 minuti.
const HEARTBEAT_INTERVAL_MS = 60_000;
const HEARTBEAT_TIMEOUT_MS = 15_000;

export function useWorkerHeartbeat(enabled) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!enabled) return;

    let stopped = false;
    let activeController = null;

    async function ping() {
      // Ne prakjame paralelni baranja ako prethodnoto se uste trae
      if (stopped || activeController || !window.navigator.onLine) return;

      const controller = new AbortController();
      activeController = controller;
      const timeout = window.setTimeout(
        () => controller.abort(),
        HEARTBEAT_TIMEOUT_MS,
      );

      try {
        await sendTabletHeartbeat({ signal: controller.signal });
      } catch (error) {
        if (stopped || controller.signal.aborted) return;

        if (isTabletNotVerifiedError(error)) {
          stopped = true;
          navigate('/tablet-not-registered', { replace: true });
        } else if (
          error.status === 401 ||
          error.code === 'SESSION_ENDED' ||
          error.code === 'ACCOUNT_DISABLED'
        ) {
          stopped = true;
          navigate('/sign-in', { replace: true });
        }
        // Mrezna greska ne e odjava. Globalniot health banner ja pokazuva,
        // a sledniot ping probuva pak. Ne kreirame nova smena od tuka
      } finally {
        window.clearTimeout(timeout);
        activeController = null;
      }
    }

    function onVisible() {
      if (document.visibilityState === 'visible') void ping();
    }

    // Vednas po proverena worker sesija, pa sekoja minuta.
    void ping();
    const interval = window.setInterval(ping, HEARTBEAT_INTERVAL_MS);
    window.addEventListener('online', ping);
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      stopped = true;
      window.clearInterval(interval);
      window.removeEventListener('online', ping);
      document.removeEventListener('visibilitychange', onVisible);
      activeController?.abort();
    };
  }, [enabled, navigate]);
}
