import { useId } from 'react';

export default function Input({
  label,
  error,
  hint,
  id,
  className = '',
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-ink"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`w-full h-10 px-3 rounded-lg border bg-input-bg text-sm text-ink placeholder:text-ink-muted/70 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary disabled:bg-muted disabled:text-ink-muted ${
          error ? 'border-danger focus:border-danger focus:ring-danger/25' : 'border-border-subtle'
        } ${className}`}
        {...props}
      />
      {error && (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      )}
      {!error && hint && <p className="text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}
