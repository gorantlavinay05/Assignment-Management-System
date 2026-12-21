import { Inbox } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  description,
  action,
}) {
  return (
    <div className="py-10 px-6 text-center flex flex-col items-center justify-center border border-dashed border-border-subtle rounded-xl bg-muted/40">
      <div className="w-10 h-10 rounded-lg bg-surface border border-border-subtle shadow-xs flex items-center justify-center text-ink-muted mb-3">
        <Icon className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="font-display text-sm font-semibold text-ink">{title}</h3>
      {description && (
        <p className="text-xs text-ink-muted mt-1 max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
