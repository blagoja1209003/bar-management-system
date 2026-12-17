import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '../../components/ui/Button.jsx';
import { DismissibleNotice } from '../../components/ui/DismissibleNotice.jsx';
import {
  acceptNextTicket,
  finishTicket,
  loadWorkQueue,
  subscribeToStationEvents
} from '../../api/tickets.js';

import { calculateElapsedMinutes } from '../../utils/time.js';

import { useTicketBeeper } from '../../hooks/useTicketBeep';

const secondaryButtonStyle = {
  backgroundColor: '#e8ece9',
  color: '#334139',
};
import { useNavigate } from 'react-router-dom';

import { isTabletNotVerifiedError } from '../../api/tablets.js';
import { useServerHealthState } from '../../context/ServerHealthContext.js';


const TEN_SECONDS_MS=10000;

export function WorkQueue() {
  const [activeWork, setActiveWork] = useState(null);
  const [isQuickSwitchOpen, setIsQuickSwitchOpen] = useState(false);
  const [ticketQueue, setTicketQueue] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoadingQueue, setIsLoadingQueue] = useState(true);
  const [station, setStation] = useState(null);
  const [tablet, setTablet] = useState(null);
  const [isLiveConnected, setIsLiveConnected]=useState(null);
  const [onShiftEmployees, setOnShiftEmployees] = useState([]);
  const [currentTime, setCurrentTime] =
    useState(() => Date.now());
  const lastCommandRevision = useRef(null);
  const wasLiveDisconnected = useRef(false);
  const serverHealthState = useServerHealthState();


  const navigate=useNavigate();

  const handleWorkQueueError =
  useCallback(
    (error) => {
      if (
        isTabletNotVerifiedError(error)
      ) {
        navigate(
          '/tablet-not-registered',
          {
            replace: true,
          },
        );

        return;
      }

      setErrorMessage(error.message);
    },
    [navigate],
  );

  const nextTicket = ticketQueue[0] ?? null;
  const isBusy = Boolean(activeWork);
  const shouldBeep =
  Boolean(nextTicket) &&
  !isBusy &&
  !isLoadingQueue &&
  !isSubmitting &&
  !isFinishing &&
  serverHealthState === 'connected' &&
  isLiveConnected === true;

  useTicketBeeper({
    shouldBeep,
    ticketId: nextTicket?.id,
  });
  const isChangeStationDisabled =Boolean(activeWork) || isSubmitting || isFinishing;
  const queuePreviewTicket = isBusy ? nextTicket : ticketQueue[1] ?? null;
  const isFinishAvailable = activeWork?.acceptedAt
    ? (currentTime - new Date(activeWork.acceptedAt).getTime()) >= TEN_SECONDS_MS
    : false;

  const refreshWorkQueue = useCallback(
  async (stationId= null) => {
    try {
      const data = await loadWorkQueue(stationId);

      setStation(data.station);
      setTablet(data.tablet);
      setTicketQueue(data.ticketQueue);
      setActiveWork(data.activeWork);
      setOnShiftEmployees(
        data.quickSwitchCandidates,
      );
    } catch (error) {
      handleWorkQueueError(error);
    } finally {
        setIsLoadingQueue(false);
    }
  },
  [handleWorkQueueError],
  );
  useEffect(() => {
  const intervalId = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 30_000);
    return () => {
      window.clearInterval(intervalId);
    };
    }, []);
  useEffect(() => {
  const initialLoadTimer =
    window.setTimeout(() => {
      refreshWorkQueue();
    }, 0);

  return () => {
    window.clearTimeout(initialLoadTimer);
  };
}, [refreshWorkQueue]);
  useEffect(() => {
  if (!station?.id) {
    return undefined;
  }

  const unsubscribe =
    subscribeToStationEvents({
      stationId: station.id,

      onQueueChanged: (event) => {
        if (
          event.queueRevision !== null &&
          event.queueRevision === lastCommandRevision.current
        ) {
          lastCommandRevision.current = null;
          return;
        }

        refreshWorkQueue(station.id);
      },

      onConnectionChange: (isConnected) => {
        setIsLiveConnected(isConnected);

        if (
          isConnected &&
          wasLiveDisconnected.current
        ) {
          refreshWorkQueue(station.id);
        }

        wasLiveDisconnected.current =
          !isConnected;
      },

      onError: handleWorkQueueError,
    });

  return unsubscribe;
}, [station?.id, refreshWorkQueue, handleWorkQueueError]);

  function handleChangeStation(){
    if(isChangeStationDisabled){
      return;
    }
    navigate('/station-config');
  }
  async function handleAccept(employee) {
    if (!nextTicket || isBusy || isSubmitting || isFinishing) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
     const queueSnapshot = await acceptNextTicket(
       station.id,
       nextTicket,
       employee,
        );

      lastCommandRevision.current = queueSnapshot.queueRevision;
      setActiveWork(queueSnapshot.activeWork);
      setTicketQueue(queueSnapshot.ticketQueue);
      setIsQuickSwitchOpen(false);
    } catch (error) {
      handleWorkQueueError(error);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleQuickSwitchOpen() {
    if (!nextTicket || isBusy || isSubmitting || isFinishing) {
      return;
    }

    setIsQuickSwitchOpen(true);
  }

  function handleQuickSwitchSelect(employee) {
    handleAccept(employee);
  }

  function handleQuickSwitchCancel() {
    setIsQuickSwitchOpen(false);
  }

  async function handleFinish() {
    if (!activeWork || isFinishing || isSubmitting || !isFinishAvailable) {
      return;
    }

    setIsFinishing(true);
    setErrorMessage('');

    try {
      await finishTicket(activeWork);
      setActiveWork(null);
    } catch (error) {
      handleWorkQueueError(error);
    } finally {
      setIsFinishing(false);
    }
  }
  if (isLoadingQueue) {
    return (
      <main className="flex min-h-screen w-full items-center justify-center bg-[#f7f8f6] px-4 py-6 text-left text-[#17201c]">
        <div className="w-full max-w-md rounded-2xl border border-[#dce3df] bg-white p-6 text-center shadow-sm">
          <p className="text-[#65716b]">Loading work queue...</p>
        </div>
      </main>
    );
  }

  if (!station || !tablet) {
    return (
      <main className="flex min-h-screen w-full items-center justify-center bg-[#f7f8f6] px-4 py-6 text-left text-[#17201c]">
        <div className="w-full max-w-md rounded-2xl border border-[#f0b9b9] bg-[#fff1f1] p-6 text-center text-[#8c2424]">
          <p className="mb-3 font-semibold">Work queue is unavailable.</p>
          {errorMessage && <DismissibleNotice>{errorMessage}</DismissibleNotice>}

          <div className="mt-4">
            <Button variant="worker" onClick={() => window.location.reload()}>
              Retry
            </Button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="h-dvh w-full overflow-hidden bg-[#f7f8f6] px-4 py-3 text-left text-[#17201c] sm:px-6 lg:px-8">
      <div className="mx-auto grid h-full min-h-0 w-full max-w-[1180px] grid-rows-[auto_minmax(0,13fr)_minmax(0,7fr)] gap-3">
        <div className='overflow-hidden rounded-[1.15rem]'>
        <StationHeader station={station} tablet={tablet} onChangeStation={handleChangeStation} isChangeStationDisabled={isChangeStationDisabled} />
        {serverHealthState !== 'disconnected' &&
          isLiveConnected === false && (
            <ConnectionLostBanner />
          )}
        </div>

        {errorMessage && (
          <DismissibleNotice
            className="fixed top-5 left-1/2 z-40 w-[calc(100%_-_2rem)] max-w-[42rem] -translate-x-1/2 rounded-xl shadow-xl"
          >
            {errorMessage}
          </DismissibleNotice>
        )}

        <section
          className={`flex h-full min-h-0 flex-col overflow-hidden rounded-[1.75rem] border p-4 sm:p-6 ${
            activeWork
              ? 'border-[#b6dbc8] bg-[linear-gradient(135deg,#f3fbf7_0%,#eaf8f1_100%)] shadow-[0_0.7rem_2rem_rgba(8,108,66,0.10)]'
              : 'border-[#cfd9d4] bg-white'
          }`}
          aria-labelledby="work-focus-title"
        >
          {activeWork ? (
            <>
              <div className="flex min-h-12 items-start justify-between gap-4">
                <p
                  id="work-focus-title"
                  className="rounded-xl bg-[#dff2e7] px-4 py-3 text-sm font-extrabold tracking-[0.075em] text-[#086c42]"
                >
                  IN PROGRESS
                </p>
              </div>

              <RenderTicket ticket={activeWork.ticket} currentTime={currentTime} prominent timerStartedAt={activeWork.acceptedAt} timerLabel="In progress"/>

              <div className="mb-3 flex items-center gap-3 text-base text-[#435049]">
                <UserIcon className="h-7 w-7 text-[#086c42]" />
                <span>
                  Assigned to <strong>{activeWork.responsibleEmployee.name}</strong>
                </span>
              </div>

              <Button
                variant="worker"
                className="mt-auto min-h-[4.25rem] w-full shrink-0 text-xl sm:text-2xl"
                onClick={handleFinish}
                disabled={isFinishing || isSubmitting || !isFinishAvailable}
              >
                <CheckIcon />
                {isFinishing
                  ? 'Finishing...'
                  : `Finish as ${activeWork.responsibleEmployee.name}`}
              </Button>
            </>
          ) : nextTicket ? (
            <>
              <div className="flex min-h-12 items-start">
                <p
                  id="work-focus-title"
                  className="rounded-xl bg-[#dff2e7] px-4 py-3 text-sm font-extrabold tracking-[0.075em] text-[#086c42]"
                >
                  READY TO ACCEPT
                </p>
              </div>

              <RenderTicket ticket={nextTicket} currentTime={currentTime} prominent timerStartedAt={nextTicket.stationAvailableAt} timerLabel="Waiting"/>

              <Button
                variant="worker"
                className="mt-auto min-h-[4.25rem] w-full shrink-0 text-xl sm:text-2xl"
                onClick={() => handleAccept(tablet.defaultWorker)}
                disabled={isBusy || !nextTicket || isSubmitting || isFinishing}
              >
                <CheckIcon />
                {isSubmitting
                  ? 'Accepting...'
                  : `Accept as ${tablet.defaultWorker.name}`}
              </Button>

              <Button
                variant="shared"
                className="mt-3 min-h-14 w-full shrink-0 text-base sm:text-lg"
                style={secondaryButtonStyle}
                onClick={handleQuickSwitchOpen}
                disabled={isBusy || !nextTicket || isSubmitting || isFinishing}
              >
                Not {tablet.defaultWorker.name}? Accept as…
              </Button>
            </>
          ) : (
            <div className="flex flex-1 flex-col">
              <p
                id="work-focus-title"
                className="self-start rounded-lg bg-[#086c42] px-4 py-2 text-xs font-extrabold tracking-[0.075em] text-white"
              >
                STATION READY
              </p>
              <EmptyQueue />
            </div>
          )}
        </section>

        <section
          className="flex h-full min-h-0 flex-col overflow-hidden rounded-[1.75rem] border border-[#dce3df] bg-[#fbfcfb] p-4 sm:px-6"
          aria-labelledby="queue-preview-title"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p
              id="queue-preview-title"
              className="rounded-lg bg-[#e8ebe9] px-4 py-2 text-xs font-extrabold tracking-[0.075em] text-[#515b56]"
            >
              {isBusy ? 'NEXT IN QUEUE' : 'AFTER THIS TICKET'}
            </p>
            <span className="text-sm font-semibold text-[#65716b]">
              {ticketQueue.length} {ticketQueue.length === 1 ? 'ticket' : 'tickets'} remaining
            </span>
          </div>

          {queuePreviewTicket ? (
            <RenderTicket ticket={queuePreviewTicket} currentTime={currentTime} compact timerLabel='Waiting' timerStartedAt={queuePreviewTicket.stationAvailableAt}/>
          ) : (
            <p className="mt-6 text-[#65716b]">
              {isBusy
                ? 'Nothing else is waiting.'
                : 'No additional tickets are waiting.'}
            </p>
          )}
        </section>

        {isQuickSwitchOpen && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-[#121b167a] p-4 backdrop-blur-[3px]">
            <QuickSwitchPicker
              employees={onShiftEmployees}
              onSelect={handleQuickSwitchSelect}
              onCancel={handleQuickSwitchCancel}
              isSubmitting={isSubmitting}
            />
          </div>
        )}
      </div>
    </main>
  );
}

function QuickSwitchPicker({ employees, onSelect, onCancel, isSubmitting }) {
  return (
    <div
      className="w-full max-w-lg rounded-2xl border border-[#dce3df] bg-white p-6 shadow-2xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-switch-title"
    >
      <p className="mb-2 text-xs font-extrabold tracking-[0.08em] text-[#65716b]">
        QUICK SWITCH
      </p>
      <h2 id="quick-switch-title" className="mb-2 text-2xl font-bold text-[#17201c]">
        {isSubmitting ? 'Accepting...' : 'Who is accepting this ticket?'}
      </h2>
      <p className="mb-5 text-sm text-[#65716b]">
        Choose an on-shift worker. The tablet assignment will not change.
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        {employees.map((employee) => (
          <Button
            key={employee.id}
            variant="worker"
            className="min-h-16 w-full"
            onClick={() => onSelect(employee)}
            disabled={isSubmitting}
          >
            Accept as {employee.name}
          </Button>
        ))}

        <Button
          variant="shared"
          className="min-h-16 w-full"
          style={secondaryButtonStyle}
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}

function EmptyQueue() {
  return (
    <div className="flex flex-1 items-center justify-center gap-4 text-left text-[#65716b]">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-[#dff2e7] text-2xl font-extrabold text-[#086c42]">
        ✓
      </span>
      <div>
        <strong className="block text-xl text-[#17201c]">Queue clear</strong>
        <p className="mt-1">No tickets are waiting.</p>
      </div>
    </div>
  );
}

function RenderTicket({ ticket, prominent = false, compact = false, currentTime, timerStartedAt, timerLabel}) {
  const elapsedTime=calculateElapsedMinutes(timerStartedAt, currentTime);
  const isWaiting = timerLabel === 'Waiting';
  const itemCount = ticket.items.length;
  const gridRowCount = Math.max(itemCount, 1);
  const usesCompactItems = compact || !prominent;
  const minimumItemHeight = usesCompactItems ? 44 : 68;
  const maximumItemHeight = usesCompactItems ? 60 : 124;
  const itemGap = 8;
  const maximumListHeight =
    gridRowCount * maximumItemHeight +
    Math.max(gridRowCount - 1, 0) * itemGap;

  return (
    <div className="mt-3 flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 text-[#36423c]">
        <strong
          className={`rounded-lg bg-[#edf1ee] px-3 py-2 leading-none ${
            prominent
              ? 'text-3xl text-[#055432] sm:text-4xl'
              : 'text-xl text-[#535d58] sm:text-2xl'
          }`}
        >
          #{ticket.id.slice(-4)}
        </strong>

        <span className={`flex min-h-11 items-center gap-2 rounded-xl border border-[#dce3df] bg-white px-3 font-semibold ${prominent ? 'text-base sm:text-lg' : 'text-sm sm:text-base'}`}>
          <TableIcon />
          {ticket.tableRef}
        </span>

        <span
          className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 font-semibold ${
            isWaiting
              ? 'border-[#f1c77f] bg-[#fff7e8] text-[#a95805]'
              : 'border-[#9fd7b8] bg-[#eaf8f1] text-[#086c42]'
          } ${prominent ? 'text-base sm:text-lg' : 'text-sm sm:text-base'}`}
        >
          <ClockIcon />
          {elapsedTime===null ? 'Time unavailable': `${timerLabel} · ${elapsedTime} min`}
        </span>
      </div>

      <ul
        className="mt-3 grid min-h-0 flex-1 list-none content-start gap-2 overflow-y-auto overscroll-contain p-0"
        style={{
          gridTemplateRows: `repeat(${gridRowCount}, minmax(${minimumItemHeight}px, 1fr))`,
          maxHeight: `${maximumListHeight}px`,
        }}
      >
        {ticket.items.map((item) => (
          <li
            key={item.id}
            className={`grid min-h-0 items-center gap-3 overflow-hidden rounded-xl border border-[#e3e8e5] bg-[#f7f9f7] ${
              usesCompactItems
                ? 'grid-cols-[3.25rem_minmax(0,1fr)] p-2'
                : 'grid-cols-[6.5rem_minmax(0,1fr)] p-2 sm:grid-cols-[7rem_minmax(0,1fr)] sm:p-3'
            }`}
          >
            <span
              className={`grid aspect-square h-full place-self-center place-items-center rounded-lg bg-[#dff2e7] font-extrabold text-[#086c42] ${
                usesCompactItems
                  ? 'max-h-10 text-base'
                  : 'max-h-24 text-3xl sm:max-h-28 sm:text-4xl'
              }`}
            >
              {item.qty}×
            </span>

            <span className="flex min-h-0 min-w-0 flex-col justify-center overflow-hidden">
              <strong className={`block truncate text-[#17201c] ${prominent ? 'text-xl sm:text-3xl' : 'text-base'}`}>
                {item.name}
              </strong>

              {item.modifiers && (
                <small className={`${prominent ? 'mt-1 text-sm sm:mt-2 sm:text-lg' : 'mt-1 text-sm'} block truncate font-semibold uppercase tracking-wide text-[#65716b]`}>
                  {item.modifiers}
                </small>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StationHeader({
  station,
  tablet,
  onChangeStation,
  isChangeStationDisabled,
}) {
  const isCoffeeStation =
    station.type === 'COFFEE';

  const isCocktailsStation =
    station.type === 'DRINKS' ||
    station.type === 'COCKTAILS';

  const isGenericStation =
    !isCoffeeStation && !isCocktailsStation;

  return (
    <header className="flex min-h-20 items-center justify-between gap-4 bg-[#064e3b] px-5 text-white">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center text-[#d8f6e5]">
          {isCoffeeStation && <CupIcon />}

          {isCocktailsStation && (
            <DrinksIcon />
          )}

          {isGenericStation && (
            <GenericStationIcon />
          )}
        </span>

        {isGenericStation && (
          <span
            className="max-w-40 truncate text-base font-extrabold sm:max-w-64 sm:text-lg"
            title={station.name}
          >
            {station.name}
          </span>
        )}

        <button
          type="button"
          className="grid h-12 w-12 place-items-center rounded-xl border border-white/30 bg-white/10 transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Switch station"
          title="Switch station"
          onClick={onChangeStation}
          disabled={isChangeStationDisabled}
        >
          <SwitchStationIcon />
        </button>
      </div>

      <div className="flex items-center gap-3 text-sm font-bold sm:text-base">
        <span>
          {tablet.defaultWorker.name}
        </span>

        <span
          className="text-white/40"
          aria-hidden="true"
        >
          ·
        </span>

        <span className="text-[#c7e7d5]">
          {tablet.name}
        </span>
      </div>
    </header>
  );
}

function ConnectionLostBanner() {
  return (
    <DismissibleNotice
      className="border-x-0 border-b-0"
      icon={<WifiOffIcon />}
      dismissLabel="Dismiss live updates warning"
    >
      <strong>Live updates interrupted.</strong>{' '}Trying to reconnect…
    </DismissibleNotice>
  );
}

function DrinksIcon() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-11 w-11"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M13 13h38L32 35 13 13Z" />
      <path d="M32 35v18" />
      <path d="M23 55h18" />
      <path d="M43 14a7 7 0 1 1 7 7" />
    </svg>
  );
}

function GenericStationIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-10 w-10"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <rect
        x="4"
        y="4"
        width="16"
        height="16"
        rx="3"
      />

      <path d="M8 9h8M8 13h8M8 17h5" />
    </svg>
  );
}
function CupIcon() {
  return (
    <svg
      className="h-11 w-11 fill-current stroke-current stroke-[1.5]"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d="M5 8h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5V8Z" />
      <path fill="none" strokeLinecap="round" strokeLinejoin="round" d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 5c0-1 1-1 1-2M12 5c0-1 1-1 1-2" />
    </svg>
  );
}

function UserIcon({ className = '' }) {
  return (
    <svg
      className={`fill-none stroke-current stroke-[1.8] ${className}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="3" />
      <path strokeLinecap="round" d="M5.5 20a6.5 6.5 0 0 1 13 0" />
    </svg>
  );
}

function TableIcon() {
  return (
    <svg
      className="h-7 w-7 fill-none stroke-current stroke-[1.8]"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 9h16M6 9v9M18 9v9M5 13h14" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      className="h-7 w-7 fill-none stroke-current stroke-[1.8]"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      className="h-8 w-8 shrink-0 overflow-visible"
      viewBox="0 0 32 32"
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="15" fill="white" />
      <path
        d="m9 16 4.5 4.5L23 11"
        fill="none"
        stroke="#086c42"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SwitchStationIcon() {
  return (
    <svg
      className="h-6 w-6 fill-none stroke-current"
      viewBox="0 0 24 24"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7 7h11m0 0-3-3m3 3-3 3M17 17H6m0 0 3 3m-3-3 3-3"
      />
    </svg>
  );
}

function WifiOffIcon() {
  return (
    <svg
      className="h-6 w-6 shrink-0 fill-none stroke-current"
      viewBox="0 0 24 24"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2 8.5a16 16 0 0 1 3.2-2.1M8.6 5.2A16.2 16.2 0 0 1 22 8.5M5 12a10.8 10.8 0 0 1 3.1-1.8M12.5 10a10.8 10.8 0 0 1 6.5 2M8.5 15.5a5.2 5.2 0 0 1 7 0M12 19h.01M3 3l18 18"
      />
    </svg>
  );
}
