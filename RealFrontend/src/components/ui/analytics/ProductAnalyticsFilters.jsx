import {
  useCallback,
  useState,
} from 'react';

import { AnalyticsFilterValidityContext } from './AnalyticsFilterValidityContext';

const selectClassName =
  'min-h-12 min-w-40 rounded-xl border border-white/10 bg-[#102d24] px-4 py-2.5 text-sm text-white outline-none transition focus:border-emerald-300/60 focus:ring-2 focus:ring-emerald-300/15 disabled:opacity-50';

export function AnalyticsFilterBar({
  onSubmit,
  isLoading,
  children,
}) {
  const [invalidFilterIds, setInvalidFilterIds] = useState(
    () => new Set(),
  );

  const reportFilterValidity = useCallback((filterId, isValid) => {
    setInvalidFilterIds((currentIds) => {
      const nextIds = new Set(currentIds);

      if (isValid) {
        nextIds.delete(filterId);
      } else {
        nextIds.add(filterId);
      }

      return nextIds;
    });
  }, []);

  const isFormInvalid = invalidFilterIds.size > 0;

  return (
    <AnalyticsFilterValidityContext.Provider
      value={reportFilterValidity}
    >
      <form
        onSubmit={onSubmit}
        className="liquid-glass relative z-20 flex shrink-0 flex-wrap items-end gap-3 overflow-visible rounded-[20px] p-5 text-left"
      >
        {children}

        <button
          type="submit"
          disabled={isLoading || isFormInvalid}
          className="min-h-12 rounded-xl bg-emerald-300 px-6 py-2.5 text-sm font-bold text-[#052e25] transition hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? 'Applying...' : 'Apply filters'}
        </button>
      </form>
    </AnalyticsFilterValidityContext.Provider>
  );
}
export function SelectFilter({
  label,
  name,
  value,
  onChange,
  options,
  includeAllOption = false,
  allOptionLabel = 'All',
  disabled = false,
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium text-[#c7d8d0]">
      {label}

      <div className="relative">
  <select
    name={name}
    value={value}
    onChange={onChange}
    disabled={disabled}
    className={`${selectClassName} appearance-none pr-12`}
  >
    {includeAllOption && (
      <option value="">
        {allOptionLabel}
      </option>
    )}

    {options.map((option) => (
      <option
        key={option.id ?? option}
        value={option.id ?? option}
      >
        {option.label ?? option.name ?? option}
      </option>
    ))}
  </select>

  <svg
    aria-hidden="true"
    viewBox="0 0 20 20"
    fill="none"
    className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-200"
  >
    <path
      d="m5 7.5 5 5 5-5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
  </div>
    </label>
  );
}

export function NumberFilter({
  label,
  name,
  value,
  onChange,
  min,
  max,
  step = 1,
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium text-[#c7d8d0]">
      {label}

      <input
        type="number"
        name={name}
        value={value}
        onChange={onChange}
        min={min}
        max={max}
        step={step}
        className={`${selectClassName} w-36 min-w-0`}
      />
    </label>
  );
}

