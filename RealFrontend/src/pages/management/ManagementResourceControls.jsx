import { DismissibleNotice } from '../../components/ui/DismissibleNotice';

export function ManagementResourceCard({
  title,
  countLabel,
  addLabel,
  onAdd,
  isLoading,
  error,
  onRetry,
  isEmpty,
  emptyMessage,
  children,
  showAdd=true
}) {
  return (
    <section className="liquid-glass flex min-h-0 flex-1 flex-col overflow-hidden rounded-[20px] border border-white/[0.07]">
      <header className="flex items-center justify-between gap-4 border-b border-white/[0.07] px-6 py-5">
        <div>
          <h2 className="text-lg font-bold text-white">{title}</h2>
          <p className="mt-1 text-sm text-[#a9c0b5]">{countLabel}</p>
        </div>

        {showAdd && <button
          type="button"
          onClick={onAdd}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-300 px-5 text-sm font-black text-[#052e25] transition hover:bg-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/40"
        >
          <span aria-hidden="true" className="text-lg leading-none">+</span>
          {addLabel}
        </button>}
      </header>

      {isLoading && <ResourceStatus message={`Loading ${title.toLowerCase()}...`} isLoading />}

      {!isLoading && error && (
        <ResourceStatus
          message={error}
          actionLabel="Try again"
          onAction={onRetry}
          isError
        />
      )}

      {!isLoading && !error && isEmpty && (
        <ResourceStatus
          message={emptyMessage}
          actionLabel={addLabel}
          onAction={onAdd}
        />
      )}

      {!isLoading && !error && !isEmpty && children}
    </section>
  );
}

export function ResourceStatus({
  message,
  actionLabel,
  onAction,
  isLoading = false,
  isError = false,
}) {
  return (
    <div className="flex min-h-72 flex-1 flex-col items-center justify-center px-6 text-center">
      {isLoading && (
        <span
          aria-hidden="true"
          className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-emerald-100/20 border-t-emerald-300"
        />
      )}
      {isError ? (
        <>
          <p className="mb-3 text-sm text-[#a9c0b5]">Unable to load this list.</p>
          <DismissibleNotice appearance="dark">{message}</DismissibleNotice>
        </>
      ) : <p role="status" className="text-sm text-[#a9c0b5]">{message}</p>}
      {actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 min-h-10 rounded-lg border border-white/10 bg-white/[0.04] px-4 text-sm font-bold text-white transition hover:bg-white/[0.08]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ResourceDrawer({
  eyebrow,
  title,
  onClose,
  children,
}) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex h-full w-full max-w-lg flex-col border-l border-white/10 bg-[#10231d] p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">{eyebrow}</p>
            <h2 className="mt-1 text-xl font-bold text-white">{title}</h2>
          </div>
          <button
            type="button"
            aria-label="Close details"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-xl text-[#c7d8d0] transition hover:bg-white/[0.08] hover:text-white"
          >
            ×
          </button>
        </header>
        {children}
      </aside>
    </div>
  );
}

export function DetailValue({ label, value }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-4 py-3">
      <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#8da99c]">{label}</p>
      <p className="mt-1 font-semibold text-white">{value}</p>
    </div>
  );
}

export function ResourceField({ label, name, error, ...inputProps }) {
  const inputId = `manage-${name}`;
  const errorId = `${inputId}-error`;

  return (
    <div>
      <label htmlFor={inputId} className="mb-2 block text-sm font-bold text-[#dce7e1]">{label}</label>
      <input
        id={inputId}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-12 w-full rounded-xl border bg-black/10 px-4 text-sm text-white outline-none transition focus:bg-black/15 focus:ring-4 focus:ring-emerald-300/10 ${error ? 'border-red-300/45 focus:border-red-300' : 'border-white/10 focus:border-emerald-300/45'}`}
        {...inputProps}
      />
      {error && <p id={errorId} className="mt-1.5 text-xs font-semibold text-red-200">{error}</p>}
    </div>
  );
}

export function StatusBadge({ active, activeLabel = 'Active', inactiveLabel = 'Inactive' }) {
  return (
    <span className={`inline-flex min-h-7 items-center rounded-full border px-3 text-xs font-bold ${active ? 'border-emerald-200/20 bg-emerald-300/10 text-emerald-100' : 'border-white/10 bg-white/[0.04] text-[#8da99c]'}`}>
      {active ? activeLabel : inactiveLabel}
    </span>
  );
}

export function DangerConfirmation({
  title,
  message,
  reason,
  onReasonChange,
  error,
  onCancel,
  onSubmit,
  isSubmitting,
  submitLabel,
}) {
  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-red-300/25 bg-red-400/[0.08] p-4">
      <h3 className="font-bold text-red-100">{title}</h3>
      <p className="mt-1 text-sm leading-6 text-red-100/75">{message}</p>
      <label htmlFor="resource-action-reason" className="mb-2 mt-4 block text-sm font-bold text-red-100">Reason</label>
      <textarea
        id="resource-action-reason"
        value={reason}
        onChange={onReasonChange}
        rows={3}
        className="w-full resize-none rounded-xl border border-red-200/20 bg-black/15 px-4 py-3 text-sm text-white outline-none placeholder:text-red-100/35 focus:border-red-200/45 focus:ring-4 focus:ring-red-300/10"
        placeholder="Explain why this action is needed"
      />
      {error && <DismissibleNotice appearance="dark" className="mt-2 rounded-xl">{error}</DismissibleNotice>}
      <div className="mt-4 flex gap-3">
        <button type="button" onClick={onCancel} disabled={isSubmitting} className="min-h-11 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm font-bold text-white transition hover:bg-white/[0.08] disabled:opacity-50">
          Cancel
        </button>
        <button type="submit" disabled={isSubmitting} className="min-h-11 flex-1 rounded-xl bg-red-400/80 px-4 text-sm font-black text-white transition hover:bg-red-400 disabled:cursor-wait disabled:opacity-50">
          {isSubmitting ? 'Working...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
import { AnalyticsPageFrame } from './AnalyticsPageFrame';

export function ManagementFormFrame({
  embedded = false,
  title,
  eyebrow,
  children,
}) {
  if (embedded) {
    return children;
  }

  return (
    <AnalyticsPageFrame title={title} eyebrow={eyebrow} subtypes={[]}>
      {children}
    </AnalyticsPageFrame>
  );
}

export function ManagementCreateDrawer({
  eyebrow,
  title,
  onClose,
  children,
}) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex h-full w-full max-w-2xl flex-col border-l border-white/10 bg-[#10231d] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">{eyebrow}</p>
            <h2 className="mt-1 text-xl font-bold text-white">{title}</h2>
          </div>
          <button
            type="button"
            aria-label={`Close ${title}`}
            onClick={onClose}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm font-bold text-[#c7d8d0] transition hover:bg-white/[0.08] hover:text-white items-center"
          >
            <span>Cancel</span>
            <span aria-hidden="true" className="text-lg pb-1">×</span>
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
      </aside>
    </div>
  );
}
