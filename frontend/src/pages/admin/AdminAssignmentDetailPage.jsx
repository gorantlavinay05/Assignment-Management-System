import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  Pencil,
  Search,
} from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi.js';
import { assignmentApi } from '../../api/assignmentApi.js';
import { TARGET_TYPE_LABELS } from '../../utils/constants.js';
import {
  formatDateTime,
  formatPercentage,
  isSafeOneDriveUrl,
} from '../../utils/formatters.js';
import {
  Alert,
  Badge,
  Button,
  Card,
  DataTable,
  Input,
  Select,
  Skeleton,
} from '../../components/ui/index.js';
import TimelinessBadge from '../../components/submissions/TimelinessBadge.jsx';
import GroupProgressBar from '../../components/submissions/GroupProgressBar.jsx';
import AssignmentFormModal from '../../components/assignments/AssignmentFormModal.jsx';

export default function AdminAssignmentDetailPage() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [fullAssignment, setFullAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);

  const [studentSearch, setStudentSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [analyticsRes, asgnRes] = await Promise.all([
        analyticsApi.assignmentDetail(id),
        assignmentApi.getById(id),
      ]);
      setDetail(analyticsRes);
      setFullAssignment(asgnRes.assignment);
    } catch (err) {
      setError(err?.message || 'Unable to load assignment analytics');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const filteredStudents = useMemo(() => {
    const list = detail?.student_statuses || [];
    const q = studentSearch.trim().toLowerCase();
    return list.filter((s) => {
      if (statusFilter === 'confirmed' && s.status !== 'confirmed') return false;
      if (statusFilter === 'pending' && s.status === 'confirmed') return false;
      if (statusFilter === 'late' && !(s.status === 'confirmed' && s.is_late)) {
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
  }, [detail, studentSearch, statusFilter]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="space-y-4">
        <Link to="/admin/assignments">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Assignments
          </Button>
        </Link>
        <Alert variant="error">{error || 'Assignment not found'}</Alert>
      </div>
    );
  }

  const { assignment, summary, group_breakdown: groupBreakdown } = detail;
  const safeLink = isSafeOneDriveUrl(assignment.onedrive_link);

  const studentColumns = [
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
      key: 'step1_initiated_at',
      header: 'Initiated',
      render: (row) => (
        <span className="text-xs text-ink-muted tabular-nums">
          {formatDateTime(row.step1_initiated_at)}
        </span>
      ),
    },
    {
      key: 'confirmed_at',
      header: 'Confirmed',
      render: (row) => (
        <span className="text-xs text-ink-muted tabular-nums">
          {formatDateTime(row.confirmed_at)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <TimelinessBadge status={row.status} isLate={Boolean(row.is_late)} />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <Link to="/admin/assignments" className="inline-block mb-2">
            <Button variant="ghost" size="sm" className="-ml-2">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to Assignments
            </Button>
          </Link>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">
            {assignment.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              Due {formatDateTime(assignment.due_date)}
            </span>
            <Badge tone="neutral">
              {TARGET_TYPE_LABELS[assignment.target_type] || assignment.target_type}
            </Badge>
            {safeLink && (
              <a
                href={assignment.onedrive_link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-ink underline decoration-primary decoration-2 underline-offset-4 hover:opacity-80"
              >
                OneDrive Folder
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
          Edit Assignment
        </Button>
      </div>

      {/* Unified Summary Strip */}
      <div className="bg-surface rounded-xl border border-border-subtle shadow-[0_1px_2px_rgba(15,23,42,0.03)] grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-border-subtle">
        <div className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Targeted
          </p>
          <p className="font-display text-xl font-bold text-ink tabular-nums mt-1">
            {summary.total_targeted_students}
          </p>
        </div>
        <div className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Confirmed
          </p>
          <p className="font-display text-xl font-bold text-success tabular-nums mt-1">
            {summary.confirmed_count}
          </p>
        </div>
        <div className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Pending
          </p>
          <p className="font-display text-xl font-bold text-warning tabular-nums mt-1">
            {summary.pending_count}
          </p>
        </div>
        <div className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Late
          </p>
          <p className="font-display text-xl font-bold text-danger tabular-nums mt-1">
            {summary.late_count}
          </p>
        </div>
        <div className="p-4 col-span-2 lg:col-span-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Completion
          </p>
          <p className="font-display text-xl font-bold text-accent-fg tabular-nums mt-1">
            {formatPercentage(summary.confirmation_percentage)}
          </p>
        </div>
      </div>

      {/* Group Breakdown */}
      {groupBreakdown && groupBreakdown.length > 0 && (
        <Card
          title="Group-Level Progress"
          subtitle="Confirmation progress by group"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groupBreakdown.map((grp) => (
              <GroupProgressBar
                key={grp.group_id}
                group={{
                  group_name: grp.group_name,
                  total_members: grp.member_count,
                  confirmed_members: grp.confirmed_count,
                  progress_percentage: grp.confirmation_percentage,
                }}
              />
            ))}
          </div>
        </Card>
      )}

      {/* Student Statuses */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-ink">
            Student Confirmations ({filteredStudents.length})
          </h2>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative sm:w-64">
              <Search
                className="w-4 h-4 text-ink-muted absolute left-3 top-3 pointer-events-none"
                aria-hidden="true"
              />
              <Input
                aria-label="Search students"
                placeholder="Search name, email, ID..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select
              aria-label="Filter student status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Statuses' },
                { value: 'confirmed', label: 'Confirmed' },
                { value: 'pending', label: 'Pending / Not Started' },
                { value: 'late', label: 'Late' },
              ]}
              className="sm:w-48"
            />
          </div>
        </div>

        <DataTable
          columns={studentColumns}
          rows={filteredStudents}
          keyField="student_id"
          emptyTitle="No matching students"
          emptyDescription="No targeted students match the current filter."
        />
      </div>

      <AssignmentFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initialAssignment={fullAssignment}
        onSaved={loadDetail}
      />
    </div>
  );
}
