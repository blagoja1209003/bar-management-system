import { useState } from 'react';

import { forceSignOutEmployee } from '../../../../api/employees';
import { DismissibleNotice } from '../../DismissibleNotice';

export function LiveEmployeeCard({
  employee,
  currentTime,
  onSessionEnded,
}) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [endError, setEndError] = useState('');

  const sessionMinutes = getElapsedMinutes(
    employee.sessionStartedAt,
    currentTime,
  );

  async function handleEndSession() {
    if (isEnding) return;

    setIsEnding(true);
    setEndError('');

    try {
      await forceSignOutEmployee({
        employeeId: employee.id,
      });
      setIsConfirming(false);
      await onSessionEnded?.();
    } catch (error) {
      setEndError(error.message);
    } finally {
      setIsEnding(false);
    }
  }

  return (
    <article className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.035)]">
      <header>
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-emerald-100/15 bg-emerald-300/10 text-sm font-black text-emerald-100">
            {getInitials(employee.name)}
          </span>

          <div className="min-w-0">
            <h3 className="truncate font-bold text-white">
              {employee.name}
            </h3>
            <p className="mt-0.5 truncate text-xs text-[#8da99c]">
              {employee.station?.name ?? 'Unassigned'}
            </p>
          </div>
        </div>
      </header>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-white/[0.06] pt-4 text-sm">
        <EmployeeMetric
          label="Session time"
          value={formatDuration(sessionMinutes)}
        />
        <EmployeeMetric
          label="Tickets completed"
          value={employee.completedTicketCount}
        />
        <EmployeeMetric
          label="Items completed"
          value={employee.completedItemUnits}
        />
        <EmployeeMetric
          label="Median prep"
          value={
            employee.medianPreparationMinutes === null
              ? '—'
              : `${employee.medianPreparationMinutes} min`
          }
        />
      </dl>

      {employee.currentTicket && (
        <p className="mt-4 rounded-xl border border-sky-200/15 bg-sky-300/[0.07] px-3 py-2 text-xs font-semibold text-sky-100">
          Preparing ticket #{employee.currentTicket.id}
        </p>
      )}

      {endError && (
        <DismissibleNotice
          appearance="dark"
          className="mt-4 rounded-xl"
          resetKey={endError}
        >
          {endError}
        </DismissibleNotice>
      )}

      {isConfirming ? (
        <div className="mt-4 rounded-xl border border-red-200/20 bg-red-300/[0.07] p-3">
          <p className="text-sm font-bold text-red-100">
            End {employee.name}&apos;s session?
          </p>
          <p className="mt-1 text-xs leading-5 text-red-100/75">
            {employee.currentTicket
              ? 'Their accepted ticket will be released back to the station queue.'
              : 'They will be removed from the current shift.'}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setIsConfirming(false)}
              disabled={isEnding}
              className="min-h-10 flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs font-bold text-white transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleEndSession}
              disabled={isEnding}
              className="min-h-10 flex-1 rounded-lg border border-red-200/30 bg-red-400/15 px-3 text-xs font-bold text-red-100 transition hover:bg-red-400/25 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isEnding ? 'Ending…' : 'End session'}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setEndError('');
            setIsConfirming(true);
          }}
          className="mt-4 min-h-10 w-full rounded-xl border border-red-200/20 bg-red-300/[0.06] px-4 text-xs font-bold text-red-100 transition hover:border-red-200/35 hover:bg-red-300/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200/30"
        >
          End session
        </button>
      )}
    </article>
  );
}

function EmployeeMetric({ label, value }) {
  return (
    <div>
      <dt className="text-[0.68rem] font-semibold text-[#8da99c]">
        {label}
      </dt>
      <dd className="mt-0.5 font-bold tabular-nums text-white">
        {value}
      </dd>
    </div>
  );
}

function getElapsedMinutes(startedAt, currentTime) {
  return Math.max(
    0,
    Math.floor(
      (currentTime - new Date(startedAt).getTime()) / 60_000,
    ),
  );
}

function formatDuration(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}
