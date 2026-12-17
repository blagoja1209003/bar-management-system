export function Button({
  variant = 'shared',
  children,
  type = 'button',
  className = '',
  ...rest
}) {
  const base = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-role-worker/30 disabled:cursor-not-allowed disabled:opacity-50'

  const variantClasses = {
    shared: "bg-role-shared text-white hover:bg-role-shared-hover",
    worker: 'bg-role-worker text-white hover:bg-[#075c39]',
    management: 'bg-role-management text-white',
    guest: 'bg-role-guest text-white'
  }

  return (
    <button
      className={`${base} ${variantClasses[variant]} ${className}`}
      type={type}
      {...rest}
    >
      {children}
    </button>
  )
}
