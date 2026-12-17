import { useCallback, useEffect, useState } from 'react';
import {
  acceptNextTicket,
  finishTicket,
  loadWorkQueue,
  subscribeToStationEvents,
} from '../api/ticketsApi.js';
import { Button } from '../components/Button.jsx';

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
  const [onShiftEmployees, setOnShiftEmployees] = useState([]);
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState(null);

  const nextTicket = ticketQueue[0] ?? null;
  const isBusy = Boolean(activeWork);
  const queuePreviewTicket = isBusy ? nextTicket : ticketQueue[1] ?? null;

  const refreshWorkQueue = useCallback(async ({ showLoading = false } = {}) => {
    if (showLoading) {
      setIsLoadingQueue(true);
    }

    try {
      const data = await loadWorkQueue();
      setStation(data.station);
      setTablet(data.tablet);
      setTicketQueue(data.ticketQueue);
      setActiveWork(data.activeWork);
      setOnShiftEmployees(data.quickSwitchCandidates);
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      if (showLoading) {
        setIsLoadingQueue(false);
      }
    }
  }, []);

  useEffect(() => {
    refreshWorkQueue({ showLoading: true });

    const unsubscribe = subscribeToStationEvents({
      onQueueChanged: (event) => {
        setLastEvent(event);
        refreshWorkQueue();
      },
      onConnectionChange: setIsLiveConnected,
      onError: (error) => setErrorMessage(error.message),
    });

    return unsubscribe;
  }, [refreshWorkQueue]);

  async function handleAccept(employee) {
    if (!nextTicket || isBusy || isSubmitting || isFinishing) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const acceptedWork = await acceptNextTicket(nextTicket, employee);
      setActiveWork(acceptedWork);
      setTicketQueue((currentQueue) => currentQueue.slice(1));
      setIsQuickSwitchOpen(false);
    } catch (error) {
      setErrorMessage(error.message);

      if (error.code === 'QUEUE_CHANGED') {
        await refreshWorkQueue();
      }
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

  async function handleFinish() {
    if (!activeWork || isFinishing || isSubmitting) {
      return;
    }

    setIsFinishing(true);
    setErrorMessage('');

    try {
      await finishTicket(activeWork);
      setActiveWork(null);
    } catch (error) {
      setErrorMessage(error.message);
      await refreshWorkQueue();
    } finally {
      setIsFinishing(false);
    }
  }

  if (isLoadingQueue) {
    return (
      <main className="worker-page centered-state">
        <div className="status-card">Loading work queue...</div>
      </main>
    );
  }

  if (!station || !tablet) {
    return (
      <main className="worker-page centered-state">
        <div className="error-card unavailable-card">
          <p>{errorMessage || 'Work queue is unavailable.'}</p>
          <Button onClick={() => refreshWorkQueue({ showLoading: true })}>
            Retry
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="worker-page">
      <StationHeader
        station={station}
        tablet={tablet}
        isLiveConnected={isLiveConnected}
      />

      {errorMessage && (
        <div className="error-card" role="alert">
          {errorMessage}
        </div>
      )}

      <section
        className={`ticket-card work-focus-card ${
          activeWork ? 'active-card' : 'ready-card'
        }`}
        aria-labelledby="work-focus-title"
      >
        {activeWork ? (
          <>
            <p id="work-focus-title" className="status-badge active-status">
              IN PROGRESS
            </p>

            <RenderTicket ticket={activeWork.ticket} prominent />

            <div className="responsibility-note">
              <UserIcon />
              <span>
                Assigned to <strong>{activeWork.responsibleEmployee.name}</strong>
              </span>
            </div>

            <Button
              variant="worker"
              className="primary-action"
              onClick={handleFinish}
              disabled={isFinishing || isSubmitting}
            >
              <CheckIcon />
              {isFinishing
                ? 'Finishing...'
                : `Finish as ${activeWork.responsibleEmployee.name}`}
            </Button>
          </>
        ) : nextTicket ? (
          <>
            <p id="work-focus-title" className="status-badge ready-status">
              READY TO ACCEPT
            </p>

            <RenderTicket ticket={nextTicket} prominent />

            <div className="focus-actions">
              <Button
                variant="worker"
                className="primary-action"
                onClick={() => handleAccept(tablet.defaultWorker)}
                disabled={isBusy || !nextTicket || isSubmitting || isFinishing}
              >
                <CheckIcon />
                {isSubmitting
                  ? 'Accepting...'
                  : `Accept as ${tablet.defaultWorker.name}`}
              </Button>

              <Button
                variant="secondary"
                className="switch-worker-action"
                onClick={handleQuickSwitchOpen}
                disabled={isBusy || !nextTicket || isSubmitting || isFinishing}
              >
                Someone else is accepting
              </Button>
            </div>
          </>
        ) : (
          <div className="focus-empty">
            <p id="work-focus-title" className="status-badge ready-status">
              STATION READY
            </p>
            <EmptyQueue />
          </div>
        )}
      </section>

      <section
        className="ticket-card queue-preview-card"
        aria-labelledby="queue-preview-title"
      >
        <div className="queue-preview-heading">
          <p id="queue-preview-title" className="status-badge queued-status">
            {isBusy ? 'NEXT IN QUEUE' : 'AFTER THIS TICKET'}
          </p>
          <span className="queue-count">
            {ticketQueue.length} {ticketQueue.length === 1 ? 'ticket' : 'tickets'} waiting
          </span>
        </div>

        {queuePreviewTicket ? (
          <RenderTicket ticket={queuePreviewTicket} compact />
        ) : (
          <p className="empty-preview">
            {isBusy ? 'Nothing else is waiting.' : 'No additional tickets are waiting.'}
          </p>
        )}
      </section>

      {isQuickSwitchOpen && (
        <div className="picker-backdrop">
          <QuickSwitchPicker
            employees={onShiftEmployees}
            onSelect={handleAccept}
            onCancel={() => setIsQuickSwitchOpen(false)}
            isSubmitting={isSubmitting}
          />
        </div>
      )}

      <aside className="simulation-detail">
        REST loaded the current state. SSE is {isLiveConnected ? 'connected' : 'reconnecting'}.
        {lastEvent ? ` Last event: ${lastEvent.reason} (#${lastEvent.eventId}).` : ''}
      </aside>
    </main>
  );
}

function QuickSwitchPicker({ employees, onSelect, onCancel, isSubmitting }) {
  return (
    <div
      className="picker"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-switch-title"
    >
      <p className="eyebrow">QUICK SWITCH</p>
      <h2 id="quick-switch-title" className="picker-title">
        {isSubmitting ? 'Accepting...' : 'Who is accepting this ticket?'}
      </h2>
      <p className="picker-description">
        Choose an on-shift worker. The tablet assignment will not change.
      </p>

      <div className="picker-buttons">
        {employees.map((employee) => (
          <Button
            key={employee.id}
            variant="worker"
            onClick={() => onSelect(employee)}
            disabled={isSubmitting}
          >
            Accept as {employee.name}
          </Button>
        ))}

        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function EmptyQueue() {
  return (
    <div className="empty-queue">
      <span className="empty-check" aria-hidden="true">✓</span>
      <div>
        <strong>Queue clear</strong>
        <p>No tickets are waiting.</p>
      </div>
    </div>
  );
}

function RenderTicket({ ticket, prominent = false, compact = false }) {
  return (
    <div
      className={`ticket-content ${prominent ? 'prominent' : ''} ${
        compact ? 'compact' : ''
      }`}
    >
      <div className="ticket-meta">
        <strong className="ticket-number">#{ticket.id}</strong>
        <span className="meta-detail">
          <TableIcon />
          {ticket.tableRef}
        </span>
        <span className="meta-detail">
          <ClockIcon />
          {ticket.ageMinutes} min
        </span>
      </div>

      <ul className="item-list">
        {ticket.items.map((item) => (
          <li key={item.id}>
            <span className="quantity">{item.qty}×</span>
            <span className="item-description">
              <strong>{item.name}</strong>
              {item.modifiers && <small>{item.modifiers}</small>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StationHeader({ station, tablet, isLiveConnected }) {
  return (
    <header className="station-header">
      <div className="station-identity">
        <span className="coffee-mark" aria-hidden="true">
          <CupIcon />
        </span>
        <h1>{station.name}</h1>
      </div>

      <div className="station-facts">
        <span className="worker-avatar" aria-hidden="true">
          {tablet.defaultWorker.name.charAt(0).toUpperCase()}
        </span>
        <span className="default-worker">
          <small>Default worker</small>
          <strong>{tablet.defaultWorker.name}</strong>
        </span>
        <span className={isLiveConnected ? 'live' : 'offline'}>
          <span className="connection-dot" aria-hidden="true" />
          {isLiveConnected ? 'Live' : 'Reconnecting'}
        </span>
        <span className="visually-hidden">Tablet: {tablet.name}</span>
      </div>
    </header>
  );
}

function CupIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 8h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5V8Z" />
      <path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 5c0-1 1-1 1-2M12 5c0-1 1-1 1-2" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8" r="3" />
      <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
    </svg>
  );
}

function TableIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9h16M6 9v9M18 9v9M5 13h14" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className="action-check-icon" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="15" />
      <path d="m9 16 4.5 4.5L23 11" />
    </svg>
  );
}
