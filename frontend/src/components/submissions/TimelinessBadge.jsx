import Badge from '../ui/Badge.jsx';

export default function TimelinessBadge({ status, isLate }) {
  if (status === 'confirmed') {
    return isLate ? (
      <Badge dot tone="danger">
        Confirmed (Late)
      </Badge>
    ) : (
      <Badge dot tone="success">
        Confirmed (On Time)
      </Badge>
    );
  }
  if (status === 'pending_confirm') {
    return (
      <Badge dot tone="warning">
        Pending Confirmation
      </Badge>
    );
  }
  return (
    <Badge dot tone="neutral">
      Not Started
    </Badge>
  );
}
