const SIZE_CLASSES = {
  sm: 'w-4 h-4 border-2',
  md: 'w-6 h-6 border-2',
  lg: 'w-8 h-8 border-[3px]',
};

export default function Spinner({ size = 'md', label, className = '' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2.5 text-ink-muted ${className}`}
    >
      <span
        className={`inline-block rounded-full border-current border-t-transparent animate-spin ${
          SIZE_CLASSES[size] || SIZE_CLASSES.md
        }`}
        aria-hidden="true"
      />
      {label ? (
        <span className="text-sm font-medium">{label}</span>
      ) : (
        <span className="sr-only">Loading</span>
      )}
    </div>
  );
}
