import { useEffect, useState } from 'react';
import { DismissibleNotice } from '../../DismissibleNotice';

import { useCompletedTicketHistory } from '../../../../hooks/useCompletedTicketHistory';
import { useTicketHistoryFilterOptions } from '../../../../hooks/useTicketHistoryFilterOptions';
import { AnalyticsDateRangeFilter } from '../../analytics/AnalyticsDateRangeFilter';

const initialFilters = {
  datePreset: 'current-business-day',
  fromDate: '',
  toDate: '',
  stationId: 'all',
  employeeId: 'all',
  page: 1,
  pageSize: 10,
};

export function TicketHistoryDrawer({
  isOpen,
  onClose,
  refreshToken,
}) {
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const query = useCompletedTicketHistory({
    isOpen,
    filters: appliedFilters,
    refreshToken,
  });
  const optionsQuery = useTicketHistoryFilterOptions(isOpen);
  const stations = optionsQuery.data?.stations ?? [];
  const employees = optionsQuery.data?.employees ?? [];

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  function applyFilters(event) {
    event.preventDefault();
    setAppliedFilters({ ...draftFilters, page: 1 });
  }

  function changePage(page) {
    setAppliedFilters((current) => ({ ...current, page }));
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-[#020b08]/70 p-3 backdrop-blur-sm" onMouseDown={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-history-title"
        className="liquid-glass flex h-full w-full max-w-[68rem] flex-col overflow-visible rounded-[22px] border border-emerald-100/15 shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-start justify-between gap-5 border-b border-white/[0.07] px-6 py-5">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-emerald-300">
              COMPLETED WORK
            </p>
            <h2 id="ticket-history-title" className="mt-1 text-2xl font-bold text-white">
              Ticket history
            </h2>
            <p className="mt-1 text-sm text-[#a9c0b5]">
              Read-only station-ticket history. Item quantities are preserved.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close ticket history"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-xl text-[#c7d8d0] transition hover:bg-white/[0.08] hover:text-white"
          >
            ×
          </button>
        </header>

        <form onSubmit={applyFilters} className="relative z-20 grid shrink-0 grid-cols-[minmax(18rem,1.3fr)_repeat(2,minmax(0,1fr))_auto] items-end gap-3 border-b border-white/[0.07] bg-black/10 px-6 py-4">
          <AnalyticsDateRangeFilter
            label="Period"
            draftFilters={draftFilters}
            onPeriodChange={(periodFilters) =>
              setDraftFilters((current) => ({
                ...current,
                ...periodFilters,
              }))
            }
            options={[
              { id: 'current-business-day', label: 'Current business day' },
              { id: 'last-7-days', label: 'Last 7 days' },
              { id: 'last-30-days', label: 'Last 30 days' },
            ]}
          />
          <HistorySelect
            label="Station"
            value={draftFilters.stationId}
            onChange={(value) =>
              setDraftFilters((current) => ({ ...current, stationId: value }))
            }
            options={[{ id: 'all', name: 'All stations' }, ...stations]}
            disabled={optionsQuery.isLoading || Boolean(optionsQuery.error)}
          />
          <HistorySelect
            label="Employee"
            value={draftFilters.employeeId}
            onChange={(value) =>
              setDraftFilters((current) => ({ ...current, employeeId: value }))
            }
            options={[{ id: 'all', name: 'All employees' }, ...employees]}
            disabled={optionsQuery.isLoading || Boolean(optionsQuery.error)}
          />

          <button type="submit" className="min-h-11 rounded-xl bg-emerald-300 px-5 text-sm font-bold text-[#052e25] transition hover:bg-emerald-200">
            Apply
          </button>
        </form>

        {optionsQuery.error && (
          <DismissibleNotice appearance="dark" className="mx-6 mt-4 rounded-xl" actions={
            <button type="button" onClick={optionsQuery.retry} className="min-h-10 px-3 text-sm font-bold text-red-100 underline underline-offset-2">
              Retry filters
            </button>
          }>
            {optionsQuery.error}
          </DismissibleNotice>
        )}

        <div className="min-h-0 flex-1 overflow-auto px-6 py-4">
          {query.isLoading ? (
            <HistoryMessage message="Loading completed tickets..." />
          ) : query.error ? (
            <HistoryMessage message={query.error} isError onRetry={query.retry} />
          ) : query.data?.items.length === 0 ? (
            <HistoryMessage message="No completed tickets match these filters." />
          ) : (
            <table className="w-full min-w-[54rem] border-separate border-spacing-y-2 text-left text-sm">
              <thead className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#8da99c]">
                <tr>
                  <th className="px-3 pb-1">Ticket</th>
                  <th className="px-3 pb-1">Station</th>
                  <th className="px-3 pb-1">Employee</th>
                  <th className="px-3 pb-1">Items</th>
                  <th className="px-3 pb-1">Completed</th>
                  <th className="px-3 pb-1 text-right">Times</th>
                </tr>
              </thead>
              <tbody>
                {query.data?.items.map((ticket) => (
                  <tr key={`${ticket.station.id}-${ticket.id}`} className="bg-white/[0.035] text-[#dce7e1]">
                    <td className="rounded-l-xl px-3 py-3">
                      <strong className="block text-white">#{ticket.id}</strong>
                      <span className="text-xs text-[#8da99c]">
                        {ticket.tableRef ?? 'No table reference'}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-semibold">{ticket.station.name}</td>
                    <td className="px-3 py-3">
                      {ticket.responsibleEmployee?.name ??
                        'Employee unavailable'}
                    </td>
                    <td className="max-w-64 px-3 py-3">
                      <span className="block truncate" title={ticket.itemSummary}>{ticket.itemSummary}</span>
                      <span className="text-xs text-[#8da99c]">{ticket.itemUnits} item units</span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="block">{formatDateTime(ticket.completedAt, query.data.timeZone)}</span>
                      <span className="text-xs font-semibold text-emerald-200">Completed</span>
                    </td>
                    <td className="rounded-r-xl px-3 py-3 text-right tabular-nums">
                      <span className="block">Prep {ticket.preparationMinutes}m</span>
                      <span className="text-xs text-[#8da99c]">Wait {ticket.waitingMinutes}m</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {query.data && (
          <footer className="flex shrink-0 items-center justify-between gap-4 border-t border-white/[0.07] px-6 py-4 text-sm text-[#a9c0b5]">
            <span>{query.data.pagination.totalItems} completed tickets</span>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => changePage(query.data.pagination.page - 1)} disabled={query.data.pagination.page <= 1 || query.isLoading} className="rounded-lg border border-white/10 px-3 py-2 font-semibold text-white disabled:opacity-35">
                Previous
              </button>
              <span className="tabular-nums">Page {query.data.pagination.page} of {query.data.pagination.totalPages}</span>
              <button type="button" onClick={() => changePage(query.data.pagination.page + 1)} disabled={query.data.pagination.page >= query.data.pagination.totalPages || query.isLoading} className="rounded-lg border border-white/10 px-3 py-2 font-semibold text-white disabled:opacity-35">
                Next
              </button>
            </div>
          </footer>
        )}
      </section>
    </div>
  );
}

function HistorySelect({
  label,
  value,
  onChange,
  options,
  disabled = false,
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[0.68rem] font-bold uppercase tracking-[0.1em] text-[#8da99c]">
        {label}
      </span>
      <select value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled} className="min-h-11 w-full rounded-xl border border-white/10 bg-[#0b271f] px-3 pr-9 text-sm font-semibold text-white outline-none focus:border-emerald-300/45 disabled:cursor-wait disabled:opacity-50">
        {options.map((option) => (
          <option key={option.id} value={option.id}>{option.name}</option>
        ))}
      </select>
    </label>
  );
}

function HistoryMessage({ message, isError = false, onRetry }) {
  return (
    <div className={`flex min-h-64 flex-col items-center justify-center rounded-2xl border text-center ${isError ? 'border-red-200/15 bg-red-300/[0.06] text-red-100' : 'border-white/[0.06] bg-white/[0.02] text-[#a9c0b5]'}`}>
      {isError ? (
        <>
          <p className="mb-3">Ticket history is unavailable.</p>
          <DismissibleNotice appearance="dark">{message}</DismissibleNotice>
        </>
      ) : <p role="status">{message}</p>}
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-4 rounded-lg bg-emerald-300 px-4 py-2 text-sm font-bold text-[#052e25]">
          Retry
        </button>
      )}
    </div>
  );
}

function formatDateTime(timestamp, timeZone) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(new Date(timestamp));
}
