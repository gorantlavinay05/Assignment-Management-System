const TONE_CLASSES = {
  neutral: 'bg-secondary text-ink-muted border-border-subtle',
  brand: 'bg-accent text-accent-fg border-accent-border',
  success: 'bg-success-bg text-success border-success-border',
  warning: 'bg-warning-bg text-warning border-warning-border',
  danger: 'bg-danger-bg text-danger border-danger-border',
};

const DOT_CLASSES = {
  neutral: 'bg-ink-muted',
  brand: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
};

export default function Badge({
  children,
  tone = 'neutral',
  dot = false,
  className = '',
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border leading-4 ${
        TONE_CLASSES[tone] || TONE_CLASSES.neutral
      } ${className}`}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
            DOT_CLASSES[tone] || DOT_CLASSES.neutral
          }`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
