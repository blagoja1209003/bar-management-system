import { DismissibleNotice } from '../DismissibleNotice';

export function AnalyticsChartCard({
  title,
  description,
  children,
}) {
  return (
    <article className="relative flex h-full min-h-[24rem] flex-col p-5 text-left">
      <div
        aria-hidden="true"
        className="liquid-glass pointer-events-none absolute inset-0 rounded-[20px]"
      />

      <header className="relative shrink-0">
        <h2 className="m-0 text-xl font-bold tracking-tight text-white">
          {title}
        </h2>

        <p className="mt-1 max-w-4xl text-sm leading-6 text-[#b8cdc3]">
          {description}
        </p>
      </header>

      <div className="relative mt-3 min-h-0 flex-1">
        {children}
      </div>
    </article>
  );
}

export function AnalyticsRequestState({
  isLoading,
  error,
  empty,
  loadingMessage,
  emptyMessage,
  onRetry,
}) {
  if (isLoading) {
    return (
      <div className="liquid-glass flex h-full min-h-[24rem] items-center justify-center rounded-[20px] p-8">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-emerald-200/25 border-t-emerald-300" />
          <p className="mt-4 text-sm font-semibold text-[#c7d8d0]">
            {loadingMessage}
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="liquid-glass flex h-full min-h-[24rem] items-center justify-center rounded-[20px] p-8">
        <div className="max-w-lg text-center">
          <p className="mb-3 font-semibold text-[#c7d8d0]">Unable to load this chart.</p>
          <DismissibleNotice appearance="dark">
            {error}
          </DismissibleNotice>

          <button
            type="button"
            onClick={onRetry}
            className="mt-4 min-h-11 rounded-xl border border-red-200/25 bg-red-300/10 px-5 font-semibold text-white transition hover:bg-red-300/20"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (empty) {
    return (
      <div className="liquid-glass flex h-full min-h-[24rem] items-center justify-center rounded-[20px] p-8">
        <p className="text-sm text-[#b8cdc3]">
          {emptyMessage}
        </p>
      </div>
    );
  }

  return null;
}

export function DataQualityNotice({ warnings = [] }) {
  if (warnings.length === 0) {
    return null;
  }

  return (
    <DismissibleNotice appearance="dark" tone="warning">
      {warnings.join(' ')}
    </DismissibleNotice>
  );
}

