import { useEffect, useRef } from 'react';

import {
  TICKET_BEEPER_ENABLED,
  unlockTicketBeeper,
  playTicketBeep,
} from '../utils/ticketBeeper';

export function useTicketBeeper({
  shouldBeep,
  ticketId,
}) {
  const beepProgress=useRef({
    ticketId: null,
    count: 0,
  });
  useEffect(() => {
    if (!TICKET_BEEPER_ENABLED) {
      return;
    }

    function tryToUnlockAudio() {
      void unlockTicketBeeper();
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        tryToUnlockAudio();
      }
    }

    tryToUnlockAudio();

    window.addEventListener(
      'pointerdown',
      tryToUnlockAudio,
      true,
    );
    window.addEventListener(
      'keydown',
      tryToUnlockAudio,
      true,
    );
    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange,
    );

    return () => {
      window.removeEventListener(
        'pointerdown',
        tryToUnlockAudio,
        true,
      );
      window.removeEventListener(
        'keydown',
        tryToUnlockAudio,
        true,
      );
      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange,
      );
    };
  }, []);

  useEffect(() => {
  if (
    !TICKET_BEEPER_ENABLED ||
    !shouldBeep ||
    !ticketId
  ) {
    return;
  }

  if (beepProgress.current.ticketId !== ticketId) {
    beepProgress.current = {
      ticketId,
      count: 0,
    };
  }

  const progress = beepProgress.current;

  if (progress.count >= 4) {
    return;
  }

  let timeoutId;

  function beep() {
    playTicketBeep();
    progress.count += 1;

    if (progress.count < 4) {
      timeoutId = window.setTimeout(beep, 5_000);
    }
  }

  timeoutId = window.setTimeout(beep, 5_000);

  return () => {
    window.clearTimeout(timeoutId);
  };
}, [shouldBeep, ticketId]);
}
