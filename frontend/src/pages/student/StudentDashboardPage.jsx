import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  Users,
} from 'lucide-react';
import { courseApi } from '../../api/courseApi.js';
import { groupApi } from '../../api/groupApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  formatDateTime,
  getDeadlineUrgency,
} from '../../utils/formatters.js';
import { fetchAssignmentsWithConfirmations } from '../../utils/studentData.js';
import {
  Alert,
  AnimatedNumber,
  Badge,
  Button,
  Card,
  EmptyState,
  InteractiveCard,
  ProgressRing,
  Skeleton,
} from '../../components/ui/index.js';
import TimelinessBadge from '../../components/submissions/TimelinessBadge.jsx';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [groups, setGroups] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [asgnList, groupRes, courseRes] = await Promise.all([
        fetchAssignmentsWithConfirmations(),
        groupApi.list(),
        courseApi.list(),
      ]);
      setAssignments(asgnList);
      setGroups(groupRes.groups || []);
      setCourses(courseRes.courses || []);
    } catch (err) {
      setError(err?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const totalAssignments = assignments.length;
  const confirmedCount = assignments.filter(
    (a) => a.confirmation?.status === 'confirmed'
  ).length;
  const pendingCount = totalAssignments - confirmedCount;
  const completionPct =
    totalAssignments > 0
      ? Math.round((confirmedCount / totalAssignments) * 100)
      : 0;
  const lateCount = assignments.filter(
    (a) => a.confirmation?.status === 'confirmed' && a.confirmation?.is_late
  ).length;

  const upcomingAssignments = [...assignments]
    .filter((a) => a.confirmation?.status !== 'confirmed')
    .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))
    .slice(0, 5);

  const recentActivity = [...assignments]
    .filter((a) => a.confirmation?.status !== 'not_started')
    .sort(
      (a, b) =>
        new Date(b.confirmation?.confirmed_at || b.confirmation?.step1_initiated_at) -
        new Date(a.confirmation?.confirmed_at || a.confirmation?.step1_initiated_at)
    )
    .slice(0, 4);

  const stats = [
    {
      label: 'Total Assignments',
      value: totalAssignments,
      caption: 'Applicable to you',
      icon: ClipboardList,
      tone: 'text-accent-fg bg-accent border-accent-border',
    },
    {
      label: 'Confirmed',
      value: confirmedCount,
      caption: 'Completed submissions',
      icon: CheckCircle2,
      tone: 'text-success bg-success-bg border-success-border',
    },
    {
      label: 'Pending',
      value: pendingCount,
      caption: 'Awaiting confirmation',
      icon: Clock,
      tone: 'text-warning bg-warning-bg border-warning-border',
    },
    {
      label: 'Late Confirmations',
      value: lateCount,
      caption: 'Confirmed past due',
      icon: AlertTriangle,
      tone: 'text-danger bg-danger-bg border-danger-border',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">
            Welcome back, {user?.name}
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Track your applicable assignments, deadlines, and group memberships.
          </p>
        </div>
        <Link to="/student/assignments">
          <Button variant="secondary" size="sm">
            View all assignments
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </Link>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <InteractiveCard
              key={stat.label}
              className="bg-surface rounded-xl border border-border-subtle shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-5 flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  {stat.label}
                </p>
                {loading ? (
                  <>
                    <Skeleton className="h-7 w-12 mt-2" />
                    <Skeleton className="h-3 w-24 mt-2" />
                  </>
                ) : (
                  <>
                    <p className="font-display text-2xl font-bold text-ink tabular-nums mt-1.5">
                      <AnimatedNumber value={stat.value} />
                    </p>
                    <p className="text-xs text-ink-muted mt-1">{stat.caption}</p>
                  </>
                )}
              </div>
              {stat.label === 'Confirmed' && !loading ? (
                <ProgressRing
                  value={completionPct}
                  size={48}
                  strokeWidth={4}
                  tone="success"
                  label="Assignment completion rate"
                />
              ) : (
                <div
                  className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${stat.tone}`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
              )}
            </InteractiveCard>
          );
        })}
      </div>

      {/* Enrolled Courses */}
      <Card
        title="Enrolled Courses"
        subtitle="Select a course to view its details and assignments"
      >
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        ) : courses.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No enrolled courses"
            description="Courses you are enrolled in will appear here once assigned by your professor."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {courses.map((course) => (
              <Link
                key={course.id}
                to={`/student/courses/${course.id}`}
                className="group rounded-xl border border-border-subtle bg-elevated/40 p-4 hover:border-primary/70 hover:bg-hover transition-colors flex flex-col justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="brand">{course.code}</Badge>
                    <ArrowUpRight
                      className="w-4 h-4 text-ink-muted group-hover:text-ink transition-colors"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="font-display text-sm font-semibold text-ink group-hover:underline decoration-primary decoration-2 underline-offset-4">
                    {course.title}
                  </h3>
                  {course.description && (
                    <p className="text-xs text-ink-muted line-clamp-2">
                      {course.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between text-xs text-ink-muted pt-2 border-t border-border-subtle">
                  <span className="truncate">{course.professor_name}</span>
                  <span className="font-medium text-ink shrink-0">
                    {course.assignments_count || 0} assignment
                    {course.assignments_count === 1 ? '' : 's'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upcoming Due Dates */}
        <Card
          title="Upcoming Deadlines"
          subtitle="Pending assignments ordered by due date"
          className="lg:col-span-7"
          action={
            <Link
              to="/student/assignments"
              className="text-xs font-medium text-ink hover:text-accent-fg inline-flex items-center gap-1"
            >
              All <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          }
        >
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : upcomingAssignments.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="All caught up"
              description={
                totalAssignments === 0
                  ? 'No assignments have been assigned to you yet.'
                  : 'You have confirmed all currently applicable assignments.'
              }
            />
          ) : (
            <ul className="divide-y divide-border-subtle">
              {upcomingAssignments.map((asgn) => {
                const urgency = getDeadlineUrgency(
                  asgn.due_date,
                  asgn.confirmation?.status
                );
                return (
                  <li
                    key={asgn.id}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/student/assignments/${asgn.id}`}
                        className="text-sm font-semibold text-ink hover:underline decoration-primary decoration-2 underline-offset-4 truncate block"
                      >
                        {asgn.title}
                      </Link>
                      <p className="text-xs text-ink-muted mt-0.5 tabular-nums">
                        Due {formatDateTime(asgn.due_date)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {urgency === 'overdue' && (
                        <Badge dot tone="danger">
                          Overdue
                        </Badge>
                      )}
                      {urgency === 'approaching' && (
                        <Badge dot tone="warning">
                          Due soon
                        </Badge>
                      )}
                      <TimelinessBadge
                        status={asgn.confirmation?.status}
                        isLate={asgn.confirmation?.is_late}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* My Groups + Recent Activity */}
        <div className="lg:col-span-5 space-y-6">
          <Card
            title="My Groups"
            subtitle="Teams you belong to"
            action={
              <Link
                to="/student/groups"
                className="text-xs font-medium text-ink hover:text-accent-fg inline-flex items-center gap-1"
              >
                Manage <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            }
          >
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : groups.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No groups yet"
                description="Create a group or ask a teammate to add you."
                action={
                  <Link to="/student/groups">
                    <Button size="sm">Create Group</Button>
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-border-subtle">
                {groups.slice(0, 5).map((grp) => (
                  <li
                    key={grp.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">
                        {grp.name}
                      </p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {grp.member_count} member{grp.member_count === 1 ? '' : 's'}
                      </p>
                    </div>
                    <Badge tone={grp.my_role === 'leader' ? 'brand' : 'neutral'}>
                      {grp.my_role === 'leader' ? 'Leader' : 'Member'}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card
            title="Recent Activity"
            subtitle="Latest confirmation actions"
            action={
              <Link
                to="/student/history"
                className="text-xs font-medium text-ink hover:text-accent-fg inline-flex items-center gap-1"
              >
                History <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            }
          >
            {loading ? (
              <Skeleton className="h-16 w-full" />
            ) : recentActivity.length === 0 ? (
              <p className="text-xs text-ink-muted">
                No confirmation activity recorded yet.
              </p>
            ) : (
              <ul className="divide-y divide-border-subtle">
                {recentActivity.map((item) => (
                  <li
                    key={item.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/student/assignments/${item.id}`}
                        className="text-sm font-medium text-ink hover:underline decoration-primary decoration-2 underline-offset-4 truncate block"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {item.confirmation?.confirmed_at
                          ? `Confirmed ${formatDateTime(item.confirmation.confirmed_at)}`
                          : `Initiated ${formatDateTime(item.confirmation?.step1_initiated_at)}`}
                      </p>
                    </div>
                    <TimelinessBadge
                      status={item.confirmation?.status}
                      isLate={item.confirmation?.is_late}
                    />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
