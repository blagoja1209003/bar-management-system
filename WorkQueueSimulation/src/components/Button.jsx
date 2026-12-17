export function Button({
  variant = 'shared',
  children,
  type = 'button',
  className = '',
  ...rest
}) {
  return (
    <button
      className={`button button-${variant} ${className}`}
      type={type}
      {...rest}
    >
      {children}
    </button>
  );
}

