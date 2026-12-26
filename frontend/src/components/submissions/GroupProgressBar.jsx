import { CheckCircle2, Clock } from 'lucide-react';
import { formatDateTime, formatPercentage } from '../../utils/formatters.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import ProgressBar from '../ui/ProgressBar.jsx';

export default function GroupProgressBar({
  group,
  onAcknowledge,
  acknowledgingGroupId = null,
}) {
  const pct = Math.min(100, Math.max(0, Number(group.progress_percentage) || 0));
  const showGroupAckControls =
    group.is_group_assignment && typeof onAcknowledge === 'function';
  const isLeader = group.my_role_in_group === 'leader';

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium text-ink truncate">
            {group.group_name}
          </span>
          {group.is_group_assignment && (
            <Badge tone={group.acknowledged ? 'success' : 'warning'}>
              {group.acknowledged ? (
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                  Acknowledged
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  Pending Leader Ack
                </span>
              )}
            </Badge>
          )}
        </div>
        <span className="text-xs text-ink-muted shrink-0 font-mono">
          {group.confirmed_members}/{group.total_members} ({formatPercentage(pct)})
        </span>
      </div>

      <ProgressBar
        value={pct}
        tone={group.acknowledged ? 'success' : 'primary'}
        height="h-2"
        label={`${group.group_name} submission progress`}
      />

      {group.acknowledged && group.acknowledged_at && (
        <p className="text-xs text-ink-muted">
          Acknowledged by{' '}
          <strong className="text-ink">
            {group.acknowledged_by_name || 'Group Leader'}
          </strong>{' '}
          on {formatDateTime(group.acknowledged_at)}
        </p>
      )}

      {showGroupAckControls && !group.acknowledged && isLeader && (
        <div className="pt-1">
          <Button
            size="sm"
            onClick={() => onAcknowledge(group.group_id)}
            loading={acknowledgingGroupId === group.group_id}
            disabled={acknowledgingGroupId !== null}
          >
            Acknowledge Group Submission
          </Button>
        </div>
      )}

      {showGroupAckControls && !group.acknowledged && !isLeader && (
        <p className="text-xs text-ink-muted">
          Waiting for the group leader to acknowledge this group submission.
        </p>
      )}
    </div>
  );
}
