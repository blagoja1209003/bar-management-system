export function Input({ label, value, onChange, error, id, className = '', ...rest }) {
  return (
    <div className="flex flex-col gap-2">
      <label
        className="text-lg font-semibold text-[#34453b]"
        htmlFor={id}
      >
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={onChange}
        className={`min-h-14 w-full rounded-xl border bg-[#fbfcfb] px-4 text-lg text-[#17201c] outline-none transition-colors placeholder:text-[#9aa8a0] focus:border-[#087a4b] focus:bg-white focus:ring-4 focus:ring-[#087a4b]/10 ${
          error ? 'border-error' : 'border-[#cfd8d2]'
        } ${className} `}
        {...rest}
      />
      {error && <p className="text-sm text-error">{error}</p>}
    </div>
  )
}
