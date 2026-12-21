import { formatPercentage } from '../../utils/formatters.js';

export default function GroupProgressBar({ group }) {
  const pct = Math.min(100, Math.max(0, Number(group.progress_percentage) || 0));

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-medium text-ink truncate">{group.group_name}</span>
        <span className="text-xs text-ink-muted shrink-0 font-mono">
          {group.confirmed_members}/{group.total_members} ({formatPercentage(pct)})
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${group.group_name} submission progress`}
        className="h-2 w-full rounded-full bg-muted overflow-hidden"
      >
        <div
          className="h-full rounded-full bg-primary transition-all duration-700 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
