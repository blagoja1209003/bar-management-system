import {
  Navigate,
  Outlet,
} from 'react-router-dom';

import { useEffect, useState } from 'react';
import { useWorkerHeartbeat } from '../hooks/useWorkerHeartbeat';

import {
  loadAuthSession,
} from '../api/auth.js';

// Zastita na frontend navigacijata.
// So vistinskiot backend proverката ke bide asinhrona.
export function RequireAccess({ allowedMode }) {
  const [session, setSession] =
  useState(null);

  const [isLoadingSession, setIsLoadingSession] =
  useState(true);

  const [sessionError, setSessionError] =
  useState('');

  // Samo provereni worker strani (Station Config i Work Queue), ne login/manager.
  useWorkerHeartbeat(
    !isLoadingSession &&
    !sessionError &&
    allowedMode === 'worker' &&
    session?.accessMode === 'worker',
  );

  useEffect(() => {
  let isCancelled = false;

  async function verifySession() {
    setIsLoadingSession(true);
    setSessionError('');

    try {
      const loadedSession =
        await loadAuthSession();

      if (isCancelled) {
        return;
      }

      setSession(loadedSession);
    } catch (error) {
      if (!isCancelled) {
        setSessionError(error.message);
      }
    } finally {
      if (!isCancelled) {
        setIsLoadingSession(false);
      }
    }
  }

  verifySession();

  return () => {
    isCancelled = true;
  };
  }, []);

  if (isLoadingSession) {
  return (
    <main>
      Checking access...
    </main>
  );
  }

  if (sessionError) {
  return (
    <main role="alert">
      {sessionError}
    </main>
  );
  }

  if (!session) {
    return (
      <Navigate
        to="/sign-in"
        replace
      />
    );
  }

  if (session.accessMode !== allowedMode) {
    let correctDestination = '/sign-in';

    if (session.accessMode === 'management') {
      correctDestination = '/management';
    }

    if (session.accessMode === 'worker') {
      correctDestination = '/station-config';
    }

    return (
      <Navigate
        to={correctDestination}
        replace
      />
    );
  }

  return <Outlet />;
}
