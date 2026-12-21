import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Percent,
  Plus,
  Users,
} from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi.js';
import { formatDateTime, formatPercentage } from '../../utils/formatters.js';
import {
  Alert,
  AnimatedNumber,
  Badge,
  Button,
  Card,
  EmptyState,
  InteractiveCard,
  Skeleton,
} from '../../components/ui/index.js';
import AssignmentFormModal from '../../components/assignments/AssignmentFormModal.jsx';

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ovRes, asgnRes, grpRes] = await Promise.all([
        analyticsApi.overview(),
        analyticsApi.assignments(),
        analyticsApi.groups(),
      ]);
      setOverview(ovRes.analytics);
      setAssignments(asgnRes.assignments || []);
      setGroups(grpRes.groups || []);
    } catch (err) {
      setError(err?.message || 'Failed to load admin analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const totalTargeted = overview?.total_targeted_submissions || 0;
  const onTimePct =
    totalTargeted > 0
      ? ((overview?.on_time_confirmations || 0) / totalTargeted) * 100
      : 0;
  const latePct =
    totalTargeted > 0
      ? ((overview?.late_confirmations || 0) / totalTargeted) * 100
      : 0;
  const pendingPct = Math.max(0, 100 - onTimePct - latePct);

  const primaryKpis = [
    {
      label: 'Targeted Students',
      value: overview?.total_students_targeted ?? 0,
      caption: 'Active across assignments',
      icon: GraduationCap,
      iconTone: 'text-accent-fg bg-accent border-accent-border',
    },
    {
      label: 'Total Assignments',
      value: overview?.total_assignments ?? 0,
      caption: `${totalTargeted} expected confirmations`,
      icon: BookOpen,
      iconTone: 'text-ink bg-muted border-border-subtle',
    },
    {
      label: 'Student Groups',
      value: groups.length,
      caption: 'Self-organized teams',
      icon: Users,
      iconTone: 'text-ink bg-muted border-border-subtle',
    },
    {
      label: 'Confirmation Rate',
      value: formatPercentage(overview?.confirmation_percentage ?? 0),
      caption: `${overview?.total_confirmed ?? 0} of ${totalTargeted} confirmed`,
      icon: Percent,
      iconTone: 'text-success bg-success-bg border-success-border',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">
            Analytics Overview
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Real-time submission completion, timeliness, and group performance.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/admin/assignments">
            <Button variant="secondary" size="sm">
              Manage Assignments
            </Button>
          </Link>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Assignment
          </Button>
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {primaryKpis.map((kpi) => {
          const Icon = kpi.icon;
          const isRate = kpi.label === 'Confirmation Rate';
          const numericVal = isRate
            ? Number(overview?.confirmation_percentage ?? 0)
            : Number(kpi.value ?? 0);
          return (
            <InteractiveCard
              key={kpi.label}
              className="bg-surface rounded-xl border border-border-subtle shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-5 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {kpi.label}
                </p>
                {loading ? (
                  <>
                    <Skeleton className="h-7 w-16 mt-2" />
                    <Skeleton className="h-3 w-28 mt-2" />
                  </>
                ) : (
                  <>
                    <p className="font-display text-2xl font-bold tracking-tight text-ink tabular-nums mt-1.5">
                      <AnimatedNumber
                        value={numericVal}
                        decimals={isRate && !Number.isInteger(numericVal) ? 1 : 0}
                        suffix={isRate ? '%' : ''}
                      />
                    </p>
                    <p className="text-xs text-ink-muted mt-1 truncate">
                      {kpi.caption}
                    </p>
                  </>
                )}
              </div>
              <div
                className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${kpi.iconTone}`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
            </InteractiveCard>
          );
        })}
      </div>

      {/* Submission Health */}
      <Card
        title="Submission Health"
        subtitle={
          totalTargeted > 0
            ? `${totalTargeted} targeted student-assignment pairs`
            : 'No targeted submissions yet'
        }
      >
        {loading ? (
          <Skeleton className="h-20 w-full" />
        ) : (
          <div className="space-y-4">
            <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden flex">
              <div
                className="bg-success h-full transition-all duration-700 ease-out"
                style={{ width: `${onTimePct}%` }}
              />
              <div
                className="bg-danger h-full transition-all duration-700 ease-out"
                style={{ width: `${latePct}%` }}
              />
              <div
                className="bg-warning/70 h-full transition-all duration-700 ease-out"
                style={{ width: `${pendingPct}%` }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-lg border border-border-subtle bg-muted/50 p-3 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <CheckCircle2 className="w-4 h-4 text-success" aria-hidden="true" />
                  On Time
                </div>
                <p className="font-display text-lg font-bold text-ink tabular-nums">
                  {overview?.on_time_confirmations ?? 0}
                </p>
              </div>

              <div className="rounded-lg border border-border-subtle bg-muted/50 p-3 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <Clock className="w-4 h-4 text-warning" aria-hidden="true" />
                  Pending
                </div>
                <p className="font-display text-lg font-bold text-ink tabular-nums">
                  {overview?.total_pending ?? 0}
                </p>
              </div>

              <div className="rounded-lg border border-border-subtle bg-muted/50 p-3 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                  <AlertTriangle className="w-4 h-4 text-danger" aria-hidden="true" />
                  Late
                </div>
                <p className="font-display text-lg font-bold text-danger tabular-nums">
                  {overview?.late_confirmations ?? 0}
                </p>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Balanced 2-Column Operational Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <Card
          title="Assignment Completion"
          subtitle="Submission progress across posted assignments"
          className="h-full flex flex-col"
          action={
            <Link
              to="/admin/assignments"
              className="text-xs font-medium text-ink hover:text-accent-fg inline-flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          }
        >
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : assignments.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No assignments posted"
              description="Create your first assignment to begin tracking student confirmations."
              action={
                <Button size="sm" onClick={() => setCreateOpen(true)}>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  New Assignment
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-border-subtle">
              {assignments.slice(0, 6).map((asgn) => {
                const pct = Math.min(
                  100,
                  Math.max(0, Number(asgn.confirmation_percentage) || 0)
                );
                return (
                  <li
                    key={asgn.assignment_id}
                    className="py-3.5 first:pt-0 last:pb-0 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          to={`/admin/assignments/${asgn.assignment_id}`}
                          className="text-sm font-semibold text-ink hover:underline decoration-primary decoration-2 underline-offset-4 truncate block"
                        >
                          {asgn.title}
                        </Link>
                        <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                          Due {formatDateTime(asgn.due_date)} ·{' '}
                          {asgn.confirmed_count}/{asgn.total_targeted_students} confirmed
                          {asgn.late_count > 0 && (
                            <span className="text-danger font-medium">
                              {' '}
                              · {asgn.late_count} late
                            </span>
                          )}
                        </p>
                      </div>
                      <Badge
                        dot
                        tone={
                          pct >= 80 ? 'success' : pct > 0 ? 'warning' : 'neutral'
                        }
                      >
                        {formatPercentage(pct)}
                      </Badge>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ease-out ${
                          pct >= 80 ? 'bg-success' : 'bg-primary'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card
          title="Group Performance"
          subtitle="Read-only completion across student groups"
          className="h-full flex flex-col"
          action={
            <Link
              to="/admin/groups"
              className="text-xs font-medium text-ink hover:text-accent-fg inline-flex items-center gap-1"
            >
              Directory <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          }
        >
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : groups.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No student groups"
              description="Student-created groups will appear here automatically."
            />
          ) : (
            <ul className="divide-y divide-border-subtle">
              {groups.slice(0, 5).map((grp) => {
                const pct = Math.min(
                  100,
                  Math.max(0, Number(grp.confirmation_percentage) || 0)
                );
                return (
                  <li
                    key={grp.group_id}
                    className="py-3 first:pt-0 last:pb-0 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink truncate">
                          {grp.group_name}
                        </p>
                        <p className="text-xs text-ink-muted tabular-nums">
                          {grp.member_count} member{grp.member_count === 1 ? '' : 's'} ·{' '}
                          {grp.confirmed_count}/{grp.expected_confirmations} confirmed
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                        {formatPercentage(pct)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-700 ease-out"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <AssignmentFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={loadDashboard}
      />
    </div>
  );
}
