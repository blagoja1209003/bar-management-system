export function LiveStationCard({ station }) {
  return (
    <article className="liquid-glass relative overflow-hidden rounded-[20px] border border-white/[0.07] p-5">
      <div className="pointer-events-none absolute -right-14 -top-16 h-36 w-36 rounded-full bg-emerald-300/10 blur-3xl" />

      <header className="relative">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-emerald-100/15 bg-emerald-300/10 text-emerald-200">
            <StationIcon type={station.type} />
          </span>

          <div className="min-w-0">
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-[#8da99c]">
              Station
            </p>
            <h3 className="truncate text-xl font-bold text-white">
              {station.name}
            </h3>
          </div>
        </div>
      </header>

      <div className="relative mt-5 grid grid-cols-3 gap-2">
        <StationMetric
          label="Items completed"
          value={station.completedItemUnits}
          tone="success"
        />
        <StationMetric
          label="Tickets waiting"
          value={station.waitingTicketCount}
          tone={station.waitingTicketCount > 0 ? 'warning' : 'neutral'}
        />
        <StationMetric
          label="In progress"
          value={station.inProgressTicketCount}
          tone={station.inProgressTicketCount > 0 ? 'active' : 'neutral'}
        />
      </div>

      <div className="relative mt-4 flex items-center justify-between gap-4 rounded-xl border border-white/[0.06] bg-black/10 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[0.67rem] font-bold uppercase tracking-[0.12em] text-[#8da99c]">
            Designated worker
          </p>
          <p className="mt-0.5 truncate text-sm font-semibold text-white">
            {station.designatedWorker?.name ?? 'No worker assigned'}
          </p>
        </div>

        {station.activeTicket && (
          <div className="shrink-0 text-right">
            <p className="text-[0.67rem] font-bold uppercase tracking-[0.12em] text-emerald-300">
              Preparing now
            </p>
            <p className="mt-0.5 text-sm font-semibold text-white">
              #{station.activeTicket.id} ·{' '}
              {station.activeTicket.responsibleEmployee?.name ??
                'Worker unavailable'}
            </p>
          </div>
        )}
      </div>
    </article>
  );
}

function StationMetric({ label, value, tone }) {
  const toneClasses = {
    success: 'border-emerald-200/12 bg-emerald-300/[0.08] text-emerald-200',
    warning: 'border-amber-200/15 bg-amber-300/[0.08] text-amber-100',
    active: 'border-sky-200/15 bg-sky-300/[0.08] text-sky-100',
    neutral: 'border-white/[0.06] bg-white/[0.025] text-white',
  };

  return (
    <div className={`rounded-xl border p-3 ${toneClasses[tone]}`}>
      <strong className="block text-2xl font-black tabular-nums">
        {value}
      </strong>
      <span className="mt-1 block text-[0.68rem] font-semibold leading-4 text-[#a9c0b5]">
        {label}
      </span>
    </div>
  );
}

function StationIcon({ type }) {
  if (type === 'COFFEE') {
    return (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M5 8h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5V8Z" />
        <path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 5c0-1 1-1 1-2M12 5c0-1 1-1 1-2" strokeLinecap="round" />
      </svg>
    );
  }
  if(type==='DRINKS'||type==="COCKTAILS"){
    return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 4h16l-8 9L4 4Z" />
      <path d="M12 13v7M8 20h8" strokeLinecap="round" />
    </svg>
  );
  }
  return(
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect
        x="3"
        y="5"
        width="18"
        height="14"
        rx="2"
      />
      <path d="M3 10h18" />
      <path d="M8 5v5" />
      <path d="M16 5v5" />
      <path d="M8 15h8" />
    </svg>
  );
  
}
