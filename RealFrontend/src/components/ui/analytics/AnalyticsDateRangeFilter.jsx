import { useEffect, useRef, useState } from 'react';

import { useAnalyticsFilterValidity } from './AnalyticsFilterValidityContext';
import { SelectFilter } from './ProductAnalyticsFilters';

export function AnalyticsDateRangeFilter({
  draftFilters,
  onPeriodChange,
  options,
  allowToday = true,
  disabled = false,
  label = 'Date range',
}) {
  const popoverRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [fromDate, setFromDate] = useState(
    draftFilters.fromDate ?? '',
  );
  const [toDate, setToDate] = useState(
    draftFilters.toDate ?? '',
  );

  const maximumDate = getMaximumDate(allowToday);
  const validationMessage = getRangeValidationMessage({
    fromDate,
    toDate,
    maximumDate,
  });
  const hasCustomRange = Boolean(
    draftFilters.fromDate && draftFilters.toDate,
  );

  useAnalyticsFilterValidity(
    'custom-date-range',
    !isOpen || !validationMessage,
  );

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function closeOnOutsideClick(event) {
      if (!popoverRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    }

    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    document.addEventListener('pointerdown', closeOnOutsideClick);
    window.addEventListener('keydown', closeOnEscape);

    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  function handlePresetChange(event) {
    onPeriodChange({
      datePreset: event.target.value,
      fromDate: '',
      toDate: '',
    });
  }

  function openCalendar() {
    setFromDate(draftFilters.fromDate ?? '');
    setToDate(draftFilters.toDate ?? '');
    setIsOpen(true);
  }

  function cancelCustomRange() {
    setFromDate(draftFilters.fromDate ?? '');
    setToDate(draftFilters.toDate ?? '');
    setIsOpen(false);
  }

  function applyCustomRange() {
    if (validationMessage) {
      return;
    }

    onPeriodChange({
      datePreset: '',
      fromDate,
      toDate,
    });
    setIsOpen(false);
  }

  return (
    <div className="flex min-w-0 items-end gap-2">
      <SelectFilter
        label={label}
        name="datePreset"
        value={draftFilters.datePreset}
        onChange={handlePresetChange}
        options={options}
        disabled={disabled}
      />

      <div ref={popoverRef} className="relative">
        <button
          type="button"
          onClick={openCalendar}
          disabled={disabled}
          aria-label="Choose a custom date range"
          aria-expanded={isOpen}
          className={[
            'flex min-h-12 max-w-56 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-emerald-300/20 disabled:opacity-50',
            hasCustomRange
              ? 'border-emerald-300/55 bg-emerald-300/15 text-emerald-50'
              : 'border-white/10 bg-[#102d24] text-emerald-200 hover:border-emerald-300/40',
          ].join(' ')}
        >
          <CalendarIcon />
          {hasCustomRange && (
            <span className="truncate">
              {formatRangeLabel(
                draftFilters.fromDate,
                draftFilters.toDate,
              )}
            </span>
          )}
        </button>

        {isOpen && (
          <div className="absolute right-0 top-[calc(100%+0.5rem)] z-[70] w-[21rem] rounded-2xl border border-emerald-100/15 bg-[#08251d] p-4 text-left text-white shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-bold">Custom date range</p>
                <p className="mt-1 text-xs text-[#9db4a9]">
                  Choose an inclusive start date and end date.
                </p>
              </div>
              <CalendarIcon />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <DateInput
                label="Start date"
                value={fromDate}
                onChange={setFromDate}
                max={toDate || maximumDate}
              />
              <DateInput
                label="End date"
                value={toDate}
                onChange={setToDate}
                min={fromDate}
                max={maximumDate}
              />
            </div>

            <div className="mt-3 min-h-5">
              {validationMessage && (
                <p className="text-xs font-semibold text-red-200" role="alert">
                  {validationMessage}
                </p>
              )}
            </div>

            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={cancelCustomRange}
                className="min-h-10 rounded-lg border border-white/10 px-4 text-sm font-semibold text-[#c7d8d0] transition hover:bg-white/[0.06] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyCustomRange}
                disabled={Boolean(validationMessage)}
                className="min-h-10 rounded-lg bg-emerald-300 px-4 text-sm font-bold text-[#052e25] transition hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DateInput({
  label,
  value,
  onChange,
  min,
  max,
}) {
  return (
    <label className="text-xs font-semibold text-[#c7d8d0]">
      {label}
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        min={min}
        max={max}
        className="mt-1.5 min-h-11 w-full rounded-xl border border-white/10 bg-[#102d24] px-3 text-sm text-white outline-none [color-scheme:dark] focus:border-emerald-300/60 focus:ring-2 focus:ring-emerald-300/15"
      />
    </label>
  );
}

function CalendarIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className="h-5 w-5 shrink-0"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </svg>
  );
}

function getRangeValidationMessage({
  fromDate,
  toDate,
  maximumDate,
}) {
  if (!fromDate || !toDate) {
    return 'Choose both a start date and an end date.';
  }

  const fromTime = parseDate(fromDate);
  const toTime = parseDate(toDate);

  if (!Number.isFinite(fromTime) || !Number.isFinite(toTime)) {
    return 'Choose valid calendar dates.';
  }

  if (fromTime > toTime) {
    return 'The end date must be on or after the start date.';
  }

  if (toDate > maximumDate) {
    return 'This analysis cannot include that future date.';
  }

  return '';
}

function getMaximumDate(allowToday) {
  const maximum = new Date();

  if (!allowToday) {
    maximum.setDate(maximum.getDate() - 1);
  }

  return toLocalDateValue(maximum);
}

function toLocalDateValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function parseDate(value) {
  return new Date(`${value}T00:00:00Z`).getTime();
}

function formatRangeLabel(fromDate, toDate) {
  const formatter = new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

  return `${formatter.format(new Date(`${fromDate}T00:00:00Z`))} – ${formatter.format(new Date(`${toDate}T00:00:00Z`))}`;
}
