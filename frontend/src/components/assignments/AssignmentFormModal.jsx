import { useEffect, useState } from 'react';
import { courseApi } from '../../api/courseApi.js';
import { groupApi } from '../../api/groupApi.js';
import { assignmentApi } from '../../api/assignmentApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { isSafeOneDriveUrl } from '../../utils/formatters.js';
import {
  Alert,
  Button,
  Input,
  Modal,
  Select,
  Spinner,
} from '../ui/index.js';

const toLocalDateTimeInput = (isoString) => {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

export default function AssignmentFormModal({
  open,
  onClose,
  initialAssignment = null,
  defaultCourseId = null,
  onSaved,
}) {
  const isEditing = Boolean(initialAssignment?.id);
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [onedriveLink, setOnedriveLink] = useState('');
  const [targetType, setTargetType] = useState('all_students');
  const [courseId, setCourseId] = useState('');
  const [selectedGroupIds, setSelectedGroupIds] = useState([]);

  const [courses, setCourses] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setFieldErrors({});

    if (initialAssignment) {
      setTitle(initialAssignment.title || '');
      setDescription(initialAssignment.description || '');
      setDueDate(toLocalDateTimeInput(initialAssignment.due_date));
      setOnedriveLink(initialAssignment.onedrive_link || '');
      setTargetType(initialAssignment.target_type || 'all_students');
      setCourseId(
        initialAssignment.course_id ? String(initialAssignment.course_id) : ''
      );
      setSelectedGroupIds(
        initialAssignment.target_groups?.map((g) => g.id) || []
      );
    } else {
      setTitle('');
      setDescription('');
      setDueDate('');
      setOnedriveLink('');
      setTargetType('all_students');
      setCourseId(defaultCourseId ? String(defaultCourseId) : '');
      setSelectedGroupIds([]);
    }

    setLoadingGroups(true);
    Promise.all([groupApi.list(), courseApi.list().catch(() => ({ courses: [] }))])
      .then(([grpRes, crsRes]) => {
        setGroups(grpRes.groups || []);
        setCourses(crsRes.courses || []);
      })
      .catch(() => {
        setGroups([]);
        setCourses([]);
      })
      .finally(() => setLoadingGroups(false));
  }, [open, initialAssignment, defaultCourseId]);

  const toggleGroup = (groupId) => {
    setSelectedGroupIds((prev) =>
      prev.includes(groupId)
        ? prev.filter((id) => id !== groupId)
        : [...prev, groupId]
    );
  };

  const validate = () => {
    const nextErrors = {};
    if (title.trim().length < 2) {
      nextErrors.title = 'Title is required (minimum 2 characters)';
    }
    if (!dueDate || Number.isNaN(new Date(dueDate).getTime())) {
      nextErrors.due_date = 'Valid due date and time are required';
    }
    if (!isSafeOneDriveUrl(onedriveLink.trim())) {
      nextErrors.onedrive_link =
        'Enter a valid HTTPS Google Drive, Google Docs, OneDrive, or SharePoint URL';
    }
    if (targetType === 'specific_groups' && selectedGroupIds.length === 0) {
      nextErrors.group_ids = 'Select at least one group';
    }
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      due_date: new Date(dueDate).toISOString(),
      onedrive_link: onedriveLink.trim(),
      target_type: targetType,
      course_id: courseId ? Number(courseId) : null,
    };

    if (targetType === 'specific_groups') {
      payload.group_ids = selectedGroupIds;
    }

    setSubmitting(true);
    try {
      if (isEditing) {
        await assignmentApi.update(initialAssignment.id, payload);
        showToast({
          title: 'Assignment updated',
          description: `"${payload.title}" has been saved.`,
          variant: 'success',
        });
      } else {
        await assignmentApi.create(payload);
        showToast({
          title: 'Assignment created',
          description: `"${payload.title}" is now live.`,
          variant: 'success',
        });
      }
      await onSaved?.();
      onClose?.();
    } catch (err) {
      setError(err?.message || 'Unable to save assignment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !submitting && onClose?.()}
      title={isEditing ? 'Edit Assignment' : 'Create Assignment'}
      description={
        isEditing
          ? 'Update assignment details or target groups.'
          : 'Post a new assignment for all students or selected groups.'
      }
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        <Input
          label="Title"
          required
          error={fieldErrors.title}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Week 4 Systems Design Report"
        />

        <div className="space-y-1.5">
          <label
            htmlFor="assignment-description"
            className="block text-sm font-medium text-ink"
          >
            Description (optional)
          </label>
          <textarea
            id="assignment-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Instructions, deliverables, and submission notes..."
            className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-input-bg text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-primary/35 focus:border-primary"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Due Date & Time"
            type="datetime-local"
            required
            error={fieldErrors.due_date}
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />

          <Select
            label="Target Audience"
            value={targetType}
            onChange={(e) => setTargetType(e.target.value)}
            options={[
              { value: 'all_students', label: 'All Students' },
              { value: 'specific_groups', label: 'Specific Groups' },
            ]}
          />
        </div>

        <Input
          label="Resource Link (Google Drive / Google Docs / OneDrive / SharePoint)"
          type="url"
          required
          error={fieldErrors.onedrive_link}
          value={onedriveLink}
          onChange={(e) => setOnedriveLink(e.target.value)}
          placeholder="https://drive.google.com/... or https://1drv.ms/..."
        />

        <Select
          label="Course (optional)"
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
          options={[
            { value: '', label: 'None (Global / Unscoped)' },
            ...courses.map((c) => ({
              value: String(c.id),
              label: `${c.code} — ${c.title}`,
            })),
          ]}
        />

        {targetType === 'specific_groups' && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-ink">Select Target Groups</p>
            {loadingGroups ? (
              <Spinner size="sm" label="Loading groups..." />
            ) : groups.length === 0 ? (
              <Alert variant="warning">
                No student groups exist yet. Switch to All Students or wait for students to create groups.
              </Alert>
            ) : (
              <div className="max-h-40 overflow-y-auto rounded-lg border border-border-subtle divide-y divide-border-subtle bg-muted/40">
                {groups.map((grp) => {
                  const checked = selectedGroupIds.includes(grp.id);
                  return (
                    <label
                      key={grp.id}
                      className="flex items-center justify-between px-3 py-2 text-sm cursor-pointer hover:bg-hover"
                    >
                      <span className="flex items-center gap-2.5 text-ink">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleGroup(grp.id)}
                          className="rounded border-border-subtle accent-primary focus:ring-primary"
                        />
                        <span className="font-medium">{grp.name}</span>
                      </span>
                      <span className="text-xs text-ink-muted">
                        {grp.member_count} member{grp.member_count === 1 ? '' : 's'}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
            {fieldErrors.group_ids && (
              <p className="text-xs text-danger">{fieldErrors.group_ids}</p>
            )}
          </div>
        )}

        <div className="pt-2 flex justify-end gap-3">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {isEditing ? 'Save Changes' : 'Create Assignment'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
