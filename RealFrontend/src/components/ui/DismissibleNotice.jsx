import { useState } from 'react';

const noticeStyles = {
  light: {
    error: 'border-[#e6a29d] bg-[#fff0ef] text-[#8c2424]',
    warning: 'border-amber-300 bg-amber-50 text-amber-900',
  },
  dark: {
    error: 'border-red-200/25 bg-red-300/10 text-red-100',
    warning: 'border-amber-200/20 bg-amber-300/10 text-amber-100',
  },
};

// Go krie samo izvestuvanjeto, ne ja menuva greskata ili konekcijata.
// Nov resetKey (ili povtorno montiranje) znaci novo izvestuvanje.
export function DismissibleNotice({
  children,
  resetKey,
  ...props
}) {
  return (
    <NoticeContent
      key={resetKey ?? (typeof children === 'string' ? children : 'notice')}
      {...props}
    >
      {children}
    </NoticeContent>
  );
}

function NoticeContent({
  children,
  appearance = 'light',
  tone = 'error',
  className = 'rounded-xl',
  icon,
  actions,
  dismissLabel = 'Dismiss warning',
}) {
  const [isDismissed, setIsDismissed] = useState(false);

  // Retry ostanuva dostapen i otkako ke se zatvori porakata.
  const actionButtons = actions ? (
    <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
      {actions}
    </div>
  ) : null;

  if (isDismissed) return actionButtons;

  return (
    <>
      <div
        role="alert"
        className={`grid shrink-0 grid-cols-[2.5rem_minmax(0,1fr)_2.5rem] items-center gap-2 border px-3 py-2 ${noticeStyles[appearance][tone]} ${className}`}
      >
        <span aria-hidden="true" />
        <div className="flex min-w-0 items-center justify-center gap-2">
          {icon}
          <div className="min-w-0 break-words text-center text-sm font-semibold [overflow-wrap:anywhere]">
            {children}
          </div>
        </div>
        <button
          type="button"
          aria-label={dismissLabel}
          onClick={() => setIsDismissed(true)}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current ${appearance === 'light' ? 'hover:bg-black/5' : 'hover:bg-white/10'}`}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      {actionButtons}
    </>
  );
}
