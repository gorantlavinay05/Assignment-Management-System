import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Pencil,
  Percent,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { courseApi } from '../../api/courseApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { TARGET_TYPE_LABELS } from '../../utils/constants.js';
import {
  formatDate,
  formatDateTime,
  formatPercentage,
} from '../../utils/formatters.js';
import {
  Alert,
  AnimatedNumber,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  ProgressRing,
  Select,
  Skeleton,
} from '../../components/ui/index.js';
import AssignmentFormModal from '../../components/assignments/AssignmentFormModal.jsx';

export default function AdminCourseDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [course, setCourse] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [lookupType, setLookupType] = useState('email');
  const [lookupValue, setLookupValue] = useState('');
  const [enrolling, setEnrolling] = useState(false);
  const [enrollStatus, setEnrollStatus] = useState('idle');
  const [enrollError, setEnrollError] = useState('');
  const enrollTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (enrollTimerRef.current) clearTimeout(enrollTimerRef.current);
    };
  }, []);

  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [createAsgnOpen, setCreateAsgnOpen] = useState(false);

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [courseRes, analyticsRes] = await Promise.all([
        courseApi.getById(id),
        courseApi.analytics(id),
      ]);
      setCourse(courseRes.course);
      setAnalytics(analyticsRes.analytics);
      setCode(courseRes.course?.code || '');
      setTitle(courseRes.course?.title || '');
      setDescription(courseRes.course?.description || '');
    } catch (err) {
      setError(err?.message || 'Unable to load course details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const handleEnroll = async (e) => {
    e.preventDefault();
    setEnrollError('');
    if (!lookupValue.trim()) {
      setEnrollError('Enter a student email or Student ID');
      return;
    }

    const payload =
      lookupType === 'email'
        ? { email: lookupValue.trim() }
        : { student_code: lookupValue.trim() };

    setEnrolling(true);
    setEnrollStatus('loading');
    try {
      const res = await courseApi.enrollStudent(id, payload);
      setLookupValue('');
      setEnrollStatus('success');
      showToast({
        title: 'Student enrolled',
        description: `${res.enrollment.name} added to ${course.code}.`,
        variant: 'success',
      });
      if (enrollTimerRef.current) clearTimeout(enrollTimerRef.current);
      enrollTimerRef.current = setTimeout(() => setEnrollStatus('idle'), 900);
      await loadCourse();
    } catch (err) {
      setEnrollStatus('error');
      setEnrollError(err?.message || 'Unable to enroll student');
    } finally {
      setEnrolling(false);
    }
  };

  const handleRemoveStudent = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await courseApi.removeStudent(id, removeTarget.id);
      showToast({
        title: 'Student removed',
        description: `${removeTarget.name} removed from ${course.code}.`,
        variant: 'info',
      });
      setRemoveTarget(null);
      await loadCourse();
    } catch (err) {
      setError(err?.message || 'Unable to remove student');
      setRemoveTarget(null);
    } finally {
      setRemoving(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setEditError('');
    if (code.trim().length < 2 || title.trim().length < 2) {
      setEditError('Valid course code and title are required');
      return;
    }
    setSavingEdit(true);
    try {
      await courseApi.update(id, {
        code: code.trim(),
        title: title.trim(),
        description: description.trim() || null,
      });
      setEditOpen(false);
      showToast({ title: 'Course updated', variant: 'success' });
      await loadCourse();
    } catch (err) {
      setEditError(err?.message || 'Unable to update course');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteCourse = async () => {
    setDeleting(true);
    try {
      await courseApi.remove(id);
      showToast({ title: 'Course deleted', variant: 'info' });
      navigate('/admin/courses', { replace: true });
    } catch (err) {
      setError(err?.message || 'Unable to delete course');
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="space-y-4">
        <Link to="/admin/courses">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Courses
          </Button>
        </Link>
        <Alert variant="error">{error || 'Course not found'}</Alert>
      </div>
    );
  }

  const enrolledStudents = course.enrolled_students || [];
  const assignments = course.assignments || [];
  const completionPct = Number(analytics?.completion_percentage ?? 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <Link to="/admin/courses" className="inline-block mb-3">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to Courses
            </Button>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5 mb-2">
            <Badge tone="brand">{course.code}</Badge>
            <span className="text-xs text-ink-muted">
              Created {formatDate(course.created_at)}
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">
            {course.title}
          </h1>
          {course.description && (
            <p className="text-sm text-ink-muted mt-1 max-w-3xl whitespace-pre-line">
              {course.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            Edit
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="w-3.5 h-3.5 text-danger" aria-hidden="true" />
            Delete
          </Button>
          <Button size="sm" onClick={() => setCreateAsgnOpen(true)}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Assignment
          </Button>
        </div>
      </div>

      {/* Course Analytics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-surface rounded-xl border border-border-subtle p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Enrolled Students</span>
            <Users className="w-4 h-4" aria-hidden="true" />
          </div>
          <p className="font-display text-2xl font-bold text-ink mt-1 tabular-nums">
            <AnimatedNumber
              value={analytics?.total_enrolled_students ?? enrolledStudents.length}
            />
          </p>
        </div>

        <div className="bg-surface rounded-xl border border-border-subtle p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Assignments</span>
            <BookOpen className="w-4 h-4" aria-hidden="true" />
          </div>
          <p className="font-display text-2xl font-bold text-ink mt-1 tabular-nums">
            <AnimatedNumber
              value={analytics?.total_assignments ?? assignments.length}
            />
          </p>
        </div>

        <div className="bg-surface rounded-xl border border-border-subtle p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Confirmed</span>
            <CheckCircle2 className="w-4 h-4 text-success" aria-hidden="true" />
          </div>
          <p className="font-display text-2xl font-bold text-success mt-1 tabular-nums">
            <AnimatedNumber value={analytics?.confirmed_submissions ?? 0} />
          </p>
        </div>

        <div className="bg-surface rounded-xl border border-border-subtle p-4">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>Pending</span>
            <Clock className="w-4 h-4 text-warning" aria-hidden="true" />
          </div>
          <p className="font-display text-2xl font-bold text-warning mt-1 tabular-nums">
            <AnimatedNumber value={analytics?.pending_submissions ?? 0} />
          </p>
        </div>

        <div className="bg-surface rounded-xl border border-border-subtle p-4 col-span-2 lg:col-span-1 flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-ink-muted">
              <span>Completion</span>
            </div>
            <p className="font-display text-lg font-bold text-ink mt-1 tabular-nums">
              {formatPercentage(completionPct)}
            </p>
          </div>
          <ProgressRing
            value={completionPct}
            size={46}
            strokeWidth={4}
            tone="success"
            label={`${course.code} completion`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Enrolled Students */}
        <Card
          title="Enrolled Students"
          subtitle={`${enrolledStudents.length} student${enrolledStudents.length === 1 ? '' : 's'} in ${course.code}`}
          className="lg:col-span-6"
        >
          <form onSubmit={handleEnroll} className="space-y-3 mb-5">
            {enrollError && <Alert variant="error">{enrollError}</Alert>}
            <div className="flex flex-col sm:flex-row gap-2">
              <Select
                aria-label="Enroll lookup method"
                value={lookupType}
                onChange={(e) => setLookupType(e.target.value)}
                options={[
                  { value: 'email', label: 'Email' },
                  { value: 'student_code', label: 'Student ID' },
                ]}
                className="sm:w-36"
              />
              <Input
                aria-label="Student email or ID"
                placeholder={
                  lookupType === 'email' ? 'student@university.edu' : 'STU101'
                }
                value={lookupValue}
                onChange={(e) => setLookupValue(e.target.value)}
                className="flex-1"
              />
              <Button
                type="submit"
                size="sm"
                loading={enrolling}
                status={enrollStatus}
              >
                {enrollStatus !== 'loading' && enrollStatus !== 'success' && (
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                )}
                Enroll
              </Button>
            </div>
          </form>

          {enrolledStudents.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No enrolled students"
              description="Enroll registered students above using their email or Student ID."
            />
          ) : (
            <ul className="divide-y divide-border-subtle">
              {enrolledStudents.map((stu) => (
                <li
                  key={stu.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink truncate">
                      {stu.name}
                    </p>
                    <p className="text-xs text-ink-muted truncate">
                      {stu.email}
                      {stu.student_code ? ` · ${stu.student_code}` : ''}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove ${stu.name}`}
                    onClick={() => setRemoveTarget(stu)}
                  >
                    <Trash2 className="w-4 h-4 text-danger" aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Course Assignments */}
        <Card
          title="Course Assignments"
          subtitle="Click an assignment to view student & group submission confirmations"
          className="lg:col-span-6"
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCreateAsgnOpen(true)}
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add
            </Button>
          }
        >
          {assignments.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No course assignments"
              description="Create an assignment scoped to this course."
            />
          ) : (
            <ul className="divide-y divide-border-subtle">
              {assignments.map((asgn) => (
                <li
                  key={asgn.id}
                  className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/admin/assignments/${asgn.id}`}
                      className="text-sm font-semibold text-ink hover:underline decoration-primary decoration-2 underline-offset-4 truncate block"
                    >
                      {asgn.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        Due {formatDateTime(asgn.due_date)}
                      </span>
                      <Badge tone="neutral">
                        {TARGET_TYPE_LABELS[asgn.target_type] || asgn.target_type}
                      </Badge>
                    </div>
                  </div>
                  <Link
                    to={`/admin/assignments/${asgn.id}`}
                    className="shrink-0"
                  >
                    <Button variant="secondary" size="sm">
                      Analytics
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Edit Course Modal */}
      <Modal
        open={editOpen}
        onClose={() => !savingEdit && setEditOpen(false)}
        title="Edit Course"
      >
        <form onSubmit={handleSaveEdit} noValidate className="space-y-4">
          {editError && <Alert variant="error">{editError}</Alert>}
          <Input
            label="Course Code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <Input
            label="Course Title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="space-y-1.5">
            <label
              htmlFor="edit-course-description"
              className="block text-sm font-medium text-ink"
            >
              Description (optional)
            </label>
            <textarea
              id="edit-course-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-input-bg text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary"
            />
          </div>
          <div className="pt-2 flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={() => setEditOpen(false)}
              disabled={savingEdit}
            >
              Cancel
            </Button>
            <Button type="submit" loading={savingEdit}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Course Modal */}
      <Modal
        open={deleteOpen}
        onClose={() => !deleting && setDeleteOpen(false)}
        title="Delete Course"
        description="Existing assignments will remain intact without a course association."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setDeleteOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteCourse} loading={deleting}>
              Delete Course
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">
          Delete <strong className="text-ink">{course.code} — {course.title}</strong>?
        </p>
      </Modal>

      {/* Remove Student Modal */}
      <Modal
        open={Boolean(removeTarget)}
        onClose={() => !removing && setRemoveTarget(null)}
        title="Remove Student"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setRemoveTarget(null)}
              disabled={removing}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleRemoveStudent} loading={removing}>
              Remove
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">
          Remove <strong className="text-ink">{removeTarget?.name}</strong> from{' '}
          <strong className="text-ink">{course.code}</strong>?
        </p>
      </Modal>

      {/* Create Assignment Pre-scoped to Course */}
      <AssignmentFormModal
        open={createAsgnOpen}
        onClose={() => setCreateAsgnOpen(false)}
        defaultCourseId={course.id}
        onSaved={loadCourse}
      />
    </div>
  );
}
