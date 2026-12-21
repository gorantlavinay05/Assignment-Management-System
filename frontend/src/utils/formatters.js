export const formatDateTime = (isoString) => {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
};

export const formatDate = (isoString) => {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
  }).format(date);
};

export const formatPercentage = (value) => {
  const num = Number(value);
  if (Number.isNaN(num)) return '0%';
  return `${Number.isInteger(num) ? num : num.toFixed(1)}%`;
};

export const getDefaultRouteForRole = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'student') return '/student';
  return '/login';
};

export const isSafeOneDriveUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'drive.google.com' ||
      host === 'docs.google.com' ||
      host === '1drv.ms' ||
      host === 'onedrive.live.com' ||
      host.endsWith('.onedrive.live.com') ||
      (host.endsWith('.sharepoint.com') && host.length > '.sharepoint.com'.length)
    );
  } catch {
    return false;
  }
};

export const getDeadlineUrgency = (dueDateIso, status) => {
  if (status === 'confirmed') return 'completed';
  const dueMs = new Date(dueDateIso).getTime();
  if (Number.isNaN(dueMs)) return 'normal';
  const diffHours = (dueMs - Date.now()) / (1000 * 60 * 60);
  if (diffHours < 0) return 'overdue';
  if (diffHours <= 48) return 'approaching';
  return 'normal';
};
