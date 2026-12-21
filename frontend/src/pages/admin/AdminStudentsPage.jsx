import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi.js';
import { formatPercentage } from '../../utils/formatters.js';
import {
  Alert,
  Badge,
  DataTable,
  Input,
  Select,
} from '../../components/ui/index.js';

export default function AdminStudentsPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsApi.students();
      setStudents(res.students || []);
    } catch (err) {
      setError(err?.message || 'Failed to load student directory');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (statusFilter === 'has_pending' && s.pending_count === 0) return false;
      if (statusFilter === 'has_late' && s.late_count === 0) return false;
      if (
        statusFilter === 'all_confirmed' &&
        (s.assigned_count === 0 || s.pending_count > 0)
      ) {
        return false;
      }
      if (q) {
        const match =
          s.name?.toLowerCase().includes(q) ||
          s.email?.toLowerCase().includes(q) ||
          s.student_code?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [students, searchQuery, statusFilter]);

  const columns = [
    {
      key: 'name',
      header: 'Student',
      render: (row) => (
        <div>
          <p className="font-medium text-ink">{row.name}</p>
          <p className="text-xs text-ink-muted">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'student_code',
      header: 'Student ID',
      render: (row) => (
        <span className="font-mono text-xs text-ink-muted">
          {row.student_code || '—'}
        </span>
      ),
    },
    {
      key: 'assigned_count',
      header: 'Assigned',
      render: (row) => <span className="font-medium tabular-nums">{row.assigned_count}</span>,
    },
    {
      key: 'confirmed_count',
      header: 'Confirmed',
      render: (row) => (
        <span className="text-success font-medium tabular-nums">{row.confirmed_count}</span>
      ),
    },
    {
      key: 'pending_count',
      header: 'Pending',
      render: (row) => (
        <span className="text-warning font-medium tabular-nums">{row.pending_count}</span>
      ),
    },
    {
      key: 'late_count',
      header: 'Late',
      render: (row) => (
        <span
          className={`tabular-nums ${
            row.late_count > 0 ? 'text-danger font-medium' : 'text-ink-muted'
          }`}
        >
          {row.late_count}
        </span>
      ),
    },
    {
      key: 'confirmation_percentage',
      header: 'Completion',
      render: (row) => (
        <Badge
          dot
          tone={
            row.confirmation_percentage >= 80
              ? 'success'
              : row.confirmation_percentage > 0
              ? 'brand'
              : 'neutral'
          }
        >
          {formatPercentage(row.confirmation_percentage)}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">
            Students Directory
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Monitor student-wise assignment confirmations, pending work, and late submissions.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative sm:w-64">
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3 top-3 pointer-events-none"
              aria-hidden="true"
            />
            <Input
              aria-label="Search students"
              placeholder="Search name, email, ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select
            aria-label="Filter students"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Students' },
              { value: 'has_pending', label: 'Has Pending' },
              { value: 'has_late', label: 'Has Late' },
              { value: 'all_confirmed', label: '100% Confirmed' },
            ]}
            className="sm:w-44"
          />
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <DataTable
        columns={columns}
        rows={filtered}
        keyField="student_id"
        loading={loading}
        emptyTitle="No students found"
        emptyDescription="No registered students match the current search or filter."
      />
    </div>
  );
}
