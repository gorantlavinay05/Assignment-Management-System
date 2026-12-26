import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BookMarked,
  BookOpen,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { courseApi } from '../../api/courseApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatPercentage } from '../../utils/formatters.js';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Input,
  Modal,
  SearchInput,
  Skeleton,
} from '../../components/ui/index.js';

export default function AdminCoursesPage() {
  const { showToast } = useToast();
  const [courses, setCourses] = useState([]);
  const [analyticsMap, setAnalyticsMap] = useState(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await courseApi.list();
      const list = res.courses || [];
      setCourses(list);

      const analyticsEntries = await Promise.all(
        list.map(async (c) => {
          try {
            const aRes = await courseApi.analytics(c.id);
            return [c.id, aRes.analytics];
          } catch {
            return [c.id, null];
          }
        })
      );
      setAnalyticsMap(new Map(analyticsEntries));
    } catch (err) {
      setError(err?.message || 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.code?.toLowerCase().includes(q) ||
        c.title?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q)
    );
  }, [courses, searchQuery]);

  const openCreateModal = () => {
    setEditingCourse(null);
    setCode('');
    setTitle('');
    setDescription('');
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (course) => {
    setEditingCourse(course);
    setCode(course.code || '');
    setTitle(course.title || '');
    setDescription(course.description || '');
    setFormError('');
    setFormOpen(true);
  };

  const handleSaveCourse = async (e) => {
    e.preventDefault();
    setFormError('');
    if (code.trim().length < 2) {
      setFormError('Course code is required (minimum 2 characters)');
      return;
    }
    if (title.trim().length < 2) {
      setFormError('Course title is required (minimum 2 characters)');
      return;
    }

    const payload = {
      code: code.trim(),
      title: title.trim(),
      description: description.trim() || null,
    };

    setSubmitting(true);
    try {
      if (editingCourse) {
        await courseApi.update(editingCourse.id, payload);
        showToast({
          title: 'Course updated',
          description: `${payload.code.toUpperCase()} — ${payload.title}`,
          variant: 'success',
        });
      } else {
        await courseApi.create(payload);
        showToast({
          title: 'Course created',
          description: `${payload.code.toUpperCase()} — ${payload.title}`,
          variant: 'success',
        });
      }
      setFormOpen(false);
      await loadCourses();
    } catch (err) {
      setFormError(err?.message || 'Unable to save course');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCourse = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await courseApi.remove(deleteTarget.id);
      showToast({
        title: 'Course deleted',
        description: `${deleteTarget.code} has been removed.`,
        variant: 'info',
      });
      setDeleteTarget(null);
      await loadCourses();
    } catch (err) {
      setError(err?.message || 'Unable to delete course');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">
            Courses
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Create courses, enroll students, and monitor course-level submission analytics.
          </p>
        </div>

        <Button onClick={openCreateModal}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          Create Course
        </Button>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <div className="bg-surface rounded-xl border border-border-subtle p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchInput
          aria-label="Search courses"
          placeholder="Search by code or title..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <p className="text-xs text-ink-muted">
          Showing <strong className="text-ink">{filteredCourses.length}</strong>{' '}
          of {courses.length} course{courses.length === 1 ? '' : 's'}
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-44 w-full" />
          ))}
        </div>
      ) : filteredCourses.length === 0 ? (
        <EmptyState
          icon={BookMarked}
          title={courses.length === 0 ? 'No courses created yet' : 'No matching courses'}
          description={
            courses.length === 0
              ? 'Create your first course to organize enrolled students and assignments.'
              : 'Try adjusting your search query.'
          }
          action={
            courses.length === 0 && (
              <Button size="sm" onClick={openCreateModal}>
                <Plus className="w-4 h-4" aria-hidden="true" />
                Create Course
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCourses.map((course) => {
            const stats = analyticsMap.get(course.id);
            const pct = stats ? Number(stats.completion_percentage) || 0 : 0;

            return (
              <article
                key={course.id}
                className="bg-surface rounded-xl border border-border-subtle shadow-[0_1px_2px_rgba(15,23,42,0.03)] p-5 flex flex-col justify-between gap-4 hover:border-border-strong transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="brand">{course.code}</Badge>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Edit ${course.code}`}
                        onClick={() => openEditModal(course)}
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete ${course.code}`}
                        onClick={() => setDeleteTarget(course)}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-danger" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  <Link
                    to={`/admin/courses/${course.id}`}
                    className="block font-display text-base font-semibold text-ink hover:underline decoration-primary decoration-2 underline-offset-4"
                  >
                    {course.title}
                  </Link>

                  <p className="text-xs text-ink-muted line-clamp-2">
                    {course.description || 'No description provided.'}
                  </p>
                </div>

                <div className="space-y-3 pt-2 border-t border-border-subtle">
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" aria-hidden="true" />
                      <strong className="text-ink">
                        {course.enrolled_students_count ?? 0}
                      </strong>{' '}
                      student{course.enrolled_students_count === 1 ? '' : 's'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <strong className="text-ink">
                        {course.assignments_count ?? 0}
                      </strong>{' '}
                      assignment{course.assignments_count === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink-muted">Completion</span>
                      <span className="font-mono font-semibold text-ink">
                        {formatPercentage(pct)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-700"
                        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                      />
                    </div>
                  </div>

                  <Link to={`/admin/courses/${course.id}`} className="block">
                    <Button variant="secondary" size="sm" className="w-full">
                      Manage Course
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Course Modal */}
      <Modal
        open={formOpen}
        onClose={() => !submitting && setFormOpen(false)}
        title={editingCourse ? 'Edit Course' : 'Create Course'}
        description="Courses organize enrolled students and scoped assignments."
      >
        <form onSubmit={handleSaveCourse} noValidate className="space-y-4">
          {formError && <Alert variant="error">{formError}</Alert>}
          <Input
            label="Course Code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="e.g., CS-301"
          />
          <Input
            label="Course Title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Distributed Systems"
          />
          <div className="space-y-1.5">
            <label
              htmlFor="course-description"
              className="block text-sm font-medium text-ink"
            >
              Description (optional)
            </label>
            <textarea
              id="course-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Course syllabus overview and notes..."
              className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-input-bg text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary"
            />
          </div>
          <div className="pt-2 flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={() => setFormOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              {editingCourse ? 'Save Changes' : 'Create Course'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Course Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete Course"
        description="Existing assignments will remain intact without a course association, while course enrollments will be removed."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleDeleteCourse}
              loading={deleting}
            >
              Delete Course
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">
          Are you sure you want to delete{' '}
          <strong className="text-ink">
            {deleteTarget?.code} — {deleteTarget?.title}
          </strong>
          ?
        </p>
      </Modal>
    </div>
  );
}
