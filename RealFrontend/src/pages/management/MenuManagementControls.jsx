export function MenuManagementField({
  label,
  name,
  error,
  multiline = false,
  ...inputProps
}) {
  const inputId = `menu-management-${name}`;
  const errorId = `${inputId}-error`;
  const FieldElement = multiline ? 'textarea' : 'input';

  return (
    <div>
      <label
        htmlFor={inputId}
        className="mb-2 block text-sm font-bold text-[#dce7e1]"
      >
        {label}
      </label>

      <FieldElement
        id={inputId}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`w-full rounded-xl border bg-black/10 px-4 text-sm text-white outline-none transition placeholder:text-[#647b70] focus:bg-black/15 focus:ring-4 focus:ring-emerald-300/10 ${
          multiline
            ? 'min-h-28 resize-y py-3'
            : 'min-h-12'
        } ${
          error
            ? 'border-red-300/45 focus:border-red-300'
            : 'border-white/10 focus:border-emerald-300/45'
        }`}
        {...inputProps}
      />

      {error && (
        <p
          id={errorId}
          className="mt-1.5 text-xs font-semibold text-red-200"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export function MenuManagementSelect({
  label,
  name,
  error,
  children,
  ...selectProps
}) {
  const selectId = `menu-management-${name}`;
  const errorId = `${selectId}-error`;

  return (
    <div>
      <label
        htmlFor={selectId}
        className="mb-2 block text-sm font-bold text-[#dce7e1]"
      >
        {label}
      </label>

      <select
        id={selectId}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-12 w-full rounded-xl border bg-[#102b24] px-4 text-sm text-white outline-none transition focus:ring-4 focus:ring-emerald-300/10 disabled:cursor-not-allowed disabled:opacity-55 ${
          error
            ? 'border-red-300/45 focus:border-red-300'
            : 'border-white/10 focus:border-emerald-300/45'
        }`}
        {...selectProps}
      >
        {children}
      </select>

      {error && (
        <p
          id={errorId}
          className="mt-1.5 text-xs font-semibold text-red-200"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export function FormSubmitButton({
  isSubmitting,
  idleLabel,
  submittingLabel,
  disabled = false,
}) {
  return (
    <button
      type="submit"
      disabled={isSubmitting || disabled}
      className="inline-flex min-h-12 min-w-44 items-center justify-center gap-2 rounded-xl bg-emerald-300 px-5 text-sm font-black text-[#052e25] shadow-[0_12px_35px_rgba(52,211,153,0.16)] transition hover:bg-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/40 disabled:cursor-wait disabled:opacity-55"
    >
      {isSubmitting && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-[#052e25]/25 border-t-[#052e25]"
        />
      )}

      {isSubmitting ? submittingLabel : idleLabel}
    </button>
  );
}
