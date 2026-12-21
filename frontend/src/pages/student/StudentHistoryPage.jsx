import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDateTime } from '../../utils/formatters.js';
import { fetchAssignmentsWithConfirmations } from '../../utils/studentData.js';
import { Alert, DataTable, Select } from '../../components/ui/index.js';
import TimelinessBadge from '../../components/submissions/TimelinessBadge.jsx';

export default function StudentHistoryPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAssignmentsWithConfirmations();
      setRows(data);
    } catch (err) {
      setError(err?.message || 'Failed to load confirmation history');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const filteredRows = useMemo(() => {
    return rows.filter((item) => {
      const status = item.confirmation?.status || 'not_started';
      const isLate = Boolean(item.confirmation?.is_late);
      if (filter === 'confirmed') return status === 'confirmed';
      if (filter === 'pending') return status !== 'confirmed';
      if (filter === 'late') return status === 'confirmed' && isLate;
      return true;
    });
  }, [rows, filter]);

  const columns = [
    {
      key: 'title',
      header: 'Assignment',
      render: (row) => (
        <Link
          to={`/student/assignments/${row.id}`}
          className="font-medium text-ink hover:underline decoration-primary decoration-2 underline-offset-4"
        >
          {row.title}
        </Link>
      ),
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (row) => (
        <span className="text-xs text-ink-muted">
          {formatDateTime(row.due_date)}
        </span>
      ),
    },
    {
      key: 'step1_initiated_at',
      header: 'Initiated',
      render: (row) => (
        <span className="text-xs text-ink-muted">
          {formatDateTime(row.confirmation?.step1_initiated_at)}
        </span>
      ),
    },
    {
      key: 'confirmed_at',
      header: 'Confirmed',
      render: (row) => (
        <span className="text-xs text-ink-muted">
          {formatDateTime(row.confirmation?.confirmed_at)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <TimelinessBadge
          status={row.confirmation?.status}
          isLate={row.confirmation?.is_late}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            Confirmation History
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Audit trail of your assignment confirmation timestamps and timeliness.
          </p>
        </div>

        <Select
          aria-label="Filter confirmation history"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          options={[
            { value: 'all', label: 'All Assignments' },
            { value: 'confirmed', label: 'Confirmed Only' },
            { value: 'pending', label: 'Pending / Not Started' },
            { value: 'late', label: 'Late Only' },
          ]}
          className="sm:w-52"
        />
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <DataTable
        columns={columns}
        rows={filteredRows}
        loading={loading}
        emptyTitle="No confirmation records"
        emptyDescription="Your assignment confirmation history will appear here once assignments are posted."
      />
    </div>
  );
}
