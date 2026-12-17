import { NavLink } from 'react-router-dom';

export function AnalyticsPageFrame({
  eyebrow = 'MANAGEMENT ANALYTICS',
  title,
  basePath,
  subtypes = [],
  children
}) {
  return (
    <section className="flex h-full min-h-0 flex-col gap-3">
      <header className="liquid-glass shrink-0 rounded-[20px] px-5 py-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.14em] text-emerald-300">
              {eyebrow}
            </p>

            <h1 className="m-0 mt-1 text-2xl font-bold tracking-tight text-white">
              {title}
            </h1>
          </div>
        </div>

        {subtypes.length > 0 && (
          <nav
            aria-label={`${title} views`}
            className="mt-4 flex gap-2 overflow-x-auto rounded-xl border border-white/[0.06] bg-black/10 p-1.5"
          >
            {subtypes.map((subtype) => (
              <NavLink
                key={subtype.id}
                to={`${basePath}/${subtype.id}`}
                className={({ isActive }) =>
                  [
                    'inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border px-4 text-sm font-semibold transition',
                    isActive
                      ? 'border-emerald-200/40 bg-emerald-300/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                      : 'border-transparent text-[#a9c0b5] hover:bg-white/[0.05] hover:text-white',
                  ].join(' ')
                }
              >
                {subtype.label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      {/*
        Grafik +config
      */}
      <div className="flex min-h-0 flex-1 flex-col">
        {children}
      </div>
    </section>
  );
}