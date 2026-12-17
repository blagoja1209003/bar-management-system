import { useCallback, useEffect, useState } from 'react';
import { DismissibleNotice } from '../../components/ui/DismissibleNotice';

import { LiveEmployeeCard } from '../../components/ui/management/live/LiveEmployeeCard';
import { LiveStationCard } from '../../components/ui/management/live/LiveStationCard';
import { LiveViewStatus } from '../../components/ui/management/live/LiveViewStatus';
import { TicketHistoryDrawer } from '../../components/ui/management/live/TicketHistoryDrawer';
import { useManagementLiveView } from '../../hooks/useManagementLiveView';
import { AnalyticsPageFrame } from './AnalyticsPageFrame';

export function Overview() {
  const liveView = useManagementLiveView();
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 30_000);

    return () => {
      window.clearInterval(timerId);
    };
  }, []);

  const closeHistory = useCallback(() => {
    setIsHistoryOpen(false);
  }, []);

  return (
    <AnalyticsPageFrame
      eyebrow="MANAGEMENT LIVE"
      title="Operations overview"
      subtypes={[]}
    >
      {liveView.isAccessDenied ? (
        <LiveViewStatus isAccessDenied />
      ) : liveView.isLoading && !liveView.data ? (
        <LiveViewStatus isLoading />
      ) : liveView.error && !liveView.data ? (
        <LiveViewStatus
          error={liveView.error}
          onRetry={liveView.retry}
        />
      ) : (
        <LiveOperationsContent
          data={liveView.data}
          currentTime={currentTime}
          error={liveView.error}
          onRetry={liveView.retry}
          onOpenHistory={() => setIsHistoryOpen(true)}
        />
      )}

      {liveView.data && !liveView.isAccessDenied && (
        <TicketHistoryDrawer
          isOpen={isHistoryOpen}
          onClose={closeHistory}
          refreshToken={liveView.lastEvent?.eventId ?? ''}
        />
      )}
    </AnalyticsPageFrame>
  );
}

function LiveOperationsContent({
  data,
  currentTime,
  error,
  onRetry,
  onOpenHistory,
}) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto pr-1">
      <section className="liquid-glass shrink-0 rounded-[20px] border border-white/[0.07] px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              Shift information
            </h2>
            <p className="mt-0.5 text-xs text-[#8da99c]">
              Current station workload and on-shift employees.
            </p>
          </div>

          <button type="button" onClick={onOpenHistory} className="min-h-11 rounded-xl border border-emerald-200/25 bg-emerald-300/10 px-4 text-sm font-bold text-emerald-100 transition hover:bg-emerald-300/20 hover:text-white">
            View ticket history
          </button>
        </div>

        {error && (
          <DismissibleNotice appearance="dark" className="mt-3 rounded-xl" actions={
            <button type="button" onClick={onRetry} className="min-h-10 px-3 text-sm font-bold text-red-100 underline underline-offset-2">Retry</button>
          }>
            {error}
          </DismissibleNotice>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2">
          <SummaryMetric label="Registered stations" value={data.summary.registeredStationCount} />
          <SummaryMetric label="Employees on shift" value={data.summary.onShiftEmployeeCount} />
          <SummaryMetric label="Tickets waiting" value={data.summary.waitingTicketCount} emphasize={data.summary.waitingTicketCount > 0} />
        </div>
      </section>

      <section className="shrink-0" aria-labelledby="live-stations-title">
        <SectionHeading id="live-stations-title" title="Stations" description="Current workload and completed item units for this business day." />
        <div className="mt-2 grid grid-cols-2 gap-3">
          {data.stations.map((station) => (
            <LiveStationCard key={station.id} station={station} />
          ))}
        </div>
      </section>

      <section className="shrink-0 pb-1" aria-labelledby="on-shift-employees-title">
        <SectionHeading id="on-shift-employees-title" title="Employees on shift" description="Simple statistics from each employee's currently open WorkSession." />
        <div className="mt-2 grid grid-cols-3 gap-3">
          {data.employees.map((employee) => (
            <LiveEmployeeCard
              key={employee.id}
              employee={employee}
              currentTime={currentTime}
              onSessionEnded={onRetry}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function SummaryMetric({ label, value, emphasize = false }) {
  return (
    <div className={`rounded-xl border px-4 py-3 ${emphasize ? 'border-amber-200/15 bg-amber-300/[0.07]' : 'border-white/[0.06] bg-white/[0.025]'}`}>
      <strong className={`block text-2xl font-black tabular-nums ${emphasize ? 'text-amber-100' : 'text-white'}`}>{value}</strong>
      <span className="mt-1 block text-xs font-semibold text-[#8da99c]">{label}</span>
    </div>
  );
}

function SectionHeading({ id, title, description }) {
  return (
    <div className="flex items-end justify-between gap-4 px-1">
      <div>
        <h2 id={id} className="text-lg font-bold text-white">{title}</h2>
        <p className="mt-0.5 text-xs text-[#8da99c]">{description}</p>
      </div>
    </div>
  );
}
