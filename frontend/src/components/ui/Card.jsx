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
      className={`bg-surface/95 backdrop-blur-xs rounded-xl border border-border-subtle shadow-[0_8px_30px_-8px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(201,205,213,0.05)] ${className}`}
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
