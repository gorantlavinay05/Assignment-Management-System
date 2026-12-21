export default function Card({
  title,
  subtitle,
  action,
  children,
  className = '',
  bodyClassName = '',
}) {
  return (
    <section
      className={`bg-surface rounded-xl border border-border-subtle shadow-[0_1px_2px_rgba(15,23,42,0.03)] ${className}`}
    >
      {(title || subtitle || action) && (
        <div className="px-5 py-3.5 border-b border-border-subtle flex items-center justify-between gap-4">
          <div className="min-w-0">
            {title && (
              <h2 className="font-display text-sm font-semibold text-ink tracking-[-0.01em] truncate">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-xs text-ink-muted mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={`p-5 ${bodyClassName}`}>{children}</div>
    </section>
  );
}
