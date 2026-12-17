import {
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';

import {
  Check,
  ChevronDown,
  Search,
} from 'lucide-react';

export function MultiSelect({
  options = [],
  selectedIds = [],
  onChange,
  maximumSelected = 5,
  label = 'Options',
  placeholder = 'Search...',
  className = '',
  disabled = false,
}) {
  const dropdownRef = useRef(null);
  const optionsId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener('pointerdown', handleOutsideClick);

    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick);
    };
  }, []);

  const searchValue = search.trim().toLowerCase();
  const visibleOptions = options.filter((option) =>
    option.name.toLowerCase().includes(searchValue),
  );
  const selectedOptions = options.filter((option) =>
    selectedIds.includes(option.id),
  );

  function toggleOption(optionId) {
    if (disabled) {
      return;
    }

    if (selectedIds.includes(optionId)) {
      if (selectedIds.length === 1) {
        return;
      }

      onChange(selectedIds.filter((id) => id !== optionId));
      return;
    }

    if (selectedIds.length < maximumSelected) {
      onChange([...selectedIds, optionId]);
    }
  }

  return (
    <div
      ref={dropdownRef}
      className={`relative min-w-[18rem] flex-1 ${className}`}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-[#c7d8d0]">
          {label}
        </p>

        <span className="text-xs text-emerald-300/80">
          {selectedIds.length}/{maximumSelected}
        </span>
      </div>

      <button
        type="button"
        disabled={disabled}
        aria-expanded={isOpen}
        aria-controls={optionsId}
        onClick={() => setIsOpen((current) => !current)}
        className="mt-1.5 flex min-h-12 w-full items-center justify-between rounded-xl border border-white/10 bg-[#102d24] px-4 text-sm text-white transition hover:border-emerald-300/35 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span>
          {selectedIds.length === 0
            ? `Select ${label.toLowerCase()}...`
            : `${selectedIds.length} selected`}
        </span>

        <ChevronDown
          aria-hidden="true"
          className={[
            'h-4 w-4 text-emerald-300 transition-transform',
            isOpen ? 'rotate-180' : '',
          ].join(' ')}
        />
      </button>

      {isOpen && (
        <div
          id={optionsId}
          className="absolute left-0 top-[calc(100%+0.4rem)] z-50 w-full min-w-72 overflow-hidden rounded-xl border border-emerald-100/15 bg-[#08251d] shadow-2xl"
        >
          <div className="border-b border-white/10 p-3">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-300/60"
              />

              <input
                type="search"
                value={search}
                placeholder={placeholder}
                aria-label={`Search ${label.toLowerCase()}`}
                onChange={(event) => setSearch(event.target.value)}
                className="min-h-10 w-full rounded-lg border border-white/10 bg-black/20 pl-9 pr-3 text-sm text-white outline-none placeholder:text-[#718a7e] focus:border-emerald-300/50"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto p-2">
            {visibleOptions.length === 0 ? (
              <p className="p-4 text-center text-sm text-[#a9c0b5]">
                No matching {label.toLowerCase()}.
              </p>
            ) : (
              visibleOptions.map((option) => {
                const isSelected = selectedIds.includes(option.id);
                const reachedLimit =
                  !isSelected && selectedIds.length >= maximumSelected;

                return (
                  <label
                    key={option.id}
                    className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm text-[#dce7e1] transition hover:bg-white/[0.06] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-40"
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      disabled={disabled || reachedLimit}
                      onChange={() => toggleOption(option.id)}
                      className="h-4 w-4 accent-emerald-400"
                    />

                    <span className="flex-1">
                      {option.name}
                    </span>

                    {isSelected && (
                      <Check className="h-4 w-4 text-emerald-300" />
                    )}
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}

      <div className="mt-2 flex min-h-7 flex-wrap gap-2">
        {selectedOptions.map((option) => (
          <button
            key={option.id}
            type="button"
            disabled={disabled || selectedIds.length === 1}
            onClick={() => toggleOption(option.id)}
            aria-label={`Remove ${option.name}`}
            title={
              selectedIds.length === 1
                ? `At least one ${label.toLowerCase().replace(/s$/, '')} must remain selected.`
                : `Remove ${option.name}`
            }
            className="rounded-full border border-emerald-200/20 bg-emerald-300/10 px-3 py-1 text-xs font-semibold text-emerald-50 transition hover:border-red-200/30 hover:bg-red-300/10 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {option.name} ×
          </button>
        ))}
      </div>
    </div>
  );
}
