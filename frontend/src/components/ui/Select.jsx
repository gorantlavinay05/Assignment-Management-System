import { useId } from 'react';

export default function Select({
  label,
  error,
  options = [],
  placeholder,
  id,
  className = '',
  children,
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className="block text-sm font-medium text-ink"
        >
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`w-full h-10 px-3 rounded-lg border bg-input-bg text-sm text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary disabled:bg-muted disabled:text-ink-muted ${
          error ? 'border-danger focus:border-danger focus:ring-danger/25' : 'border-border-subtle'
        } ${className}`}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
        {children}
      </select>
      {error && (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
