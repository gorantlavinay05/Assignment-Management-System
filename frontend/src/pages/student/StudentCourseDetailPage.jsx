import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  ClipboardList,
  UserCheck,
} from 'lucide-react';
import { courseApi } from '../../api/courseApi.js';
import {
  formatDate,
  formatDateTime,
  getDeadlineUrgency,
} from '../../utils/formatters.js';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ProgressRing,
  Skeleton,
} from '../../components/ui/index.js';
import TimelinessBadge from '../../components/submissions/TimelinessBadge.jsx';

export default function StudentCourseDetailPage() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await courseApi.getById(id);
      setCourse(res.course);
    } catch (err) {
      setError(err?.message || 'Unable to load course details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="space-y-4">
        <Link to="/student" className="inline-block">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Dashboard
          </Button>
        </Link>
        <Alert variant="error" title="Course unavailable">
          {error || 'Course not found'}
        </Alert>
      </div>
    );
  }

  const assignments = course.assignments || [];
  const confirmedInCourse = assignments.filter(
    (a) => a.confirmation?.status === 'confirmed'
  ).length;
  const coursePct =
    assignments.length > 0
      ? Math.round((confirmedInCourse / assignments.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/student" className="inline-block mb-3">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Dashboard
          </Button>
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <Badge tone="brand">{course.code}</Badge>
              {course.professor_name && (
                <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                  <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  Instructor: {course.professor_name}
                </span>
              )}
              {course.enrolled_at && (
                <span className="text-xs text-ink-muted">
                  Enrolled {formatDate(course.enrolled_at)}
                </span>
              )}
            </div>

            <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">
              {course.title}
            </h1>
            {course.description && (
              <p className="text-sm text-ink-muted mt-1.5 max-w-3xl whitespace-pre-line">
                {course.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-border-subtle bg-surface px-4 py-2.5 shrink-0">
            <ProgressRing
              value={coursePct}
              size={48}
              strokeWidth={4}
              tone="success"
              label={`${course.code} assignment completion`}
            />
            <div className="text-xs">
              <p className="font-semibold text-ink">Course Progress</p>
              <p className="text-ink-muted tabular-nums">
                {confirmedInCourse}/{assignments.length} confirmed
              </p>
            </div>
          </div>
        </div>
      </div>

      <Card
        title="Course Assignments"
        subtitle={`${assignments.length} assignment${assignments.length === 1 ? '' : 's'} available in this course`}
      >
        {assignments.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No assignments posted yet"
            description="Assignments published for this course will appear here."
          />
        ) : (
          <ul className="divide-y divide-border-subtle">
            {assignments.map((asgn) => {
              const isConfirmed = asgn.confirmation_status === 'confirmed';
              const isLate =
                isConfirmed &&
                asgn.confirmed_at &&
                new Date(asgn.confirmed_at).getTime() >
                  new Date(asgn.due_date).getTime();
              const urgency = getDeadlineUrgency(
                asgn.due_date,
                asgn.confirmation_status
              );

              return (
                <li
                  key={asgn.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/student/assignments/${asgn.id}`}
                        className="text-sm font-semibold text-ink hover:underline decoration-primary decoration-2 underline-offset-4"
                      >
                        {asgn.title}
                      </Link>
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
                    </div>
                    {asgn.description && (
                      <p className="text-xs text-ink-muted line-clamp-2">
                        {asgn.description}
                      </p>
                    )}
                    <p className="inline-flex items-center gap-1.5 text-xs text-ink-muted tabular-nums">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      Due {formatDateTime(asgn.due_date)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <TimelinessBadge
                      status={asgn.confirmation_status}
                      isLate={Boolean(isLate)}
                    />
                    <Link to={`/student/assignments/${asgn.id}`}>
                      <Button variant="secondary" size="sm">
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        Open
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
