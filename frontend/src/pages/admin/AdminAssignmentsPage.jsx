import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Calendar,
  Pencil,
  Plus,
  Search,
} from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi.js';
import { assignmentApi } from '../../api/assignmentApi.js';
import { TARGET_TYPE_LABELS } from '../../utils/constants.js';
import { formatDateTime, formatPercentage } from '../../utils/formatters.js';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Input,
  Select,
  Skeleton,
} from '../../components/ui/index.js';
import AssignmentFormModal from '../../components/assignments/AssignmentFormModal.jsx';

const PAGE_SIZE = 8;

export default function AdminAssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [statsMap, setStatsMap] = useState(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [targetFilter, setTargetFilter] = useState('all');
  const [sortBy, setSortBy] = useState('due_asc');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      setEditingAssignment(null);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [asgnRes, analyticsRes] = await Promise.all([
        assignmentApi.list(),
        analyticsApi.assignments(),
      ]);
      setAssignments(asgnRes.assignments || []);
      const map = new Map(
        (analyticsRes.assignments || []).map((item) => [item.assignment_id, item])
      );
      setStatsMap(map);
    } catch (err) {
      setError(err?.message || 'Failed to load assignments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assignments
      .filter((a) => {
        if (targetFilter !== 'all' && a.target_type !== targetFilter) {
          return false;
        }
        if (q && !a.title.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'due_asc') {
          return new Date(a.due_date) - new Date(b.due_date);
        }
        if (sortBy === 'due_desc') {
          return new Date(b.due_date) - new Date(a.due_date);
        }
        return new Date(b.created_at) - new Date(a.created_at);
      });
  }, [assignments, searchQuery, targetFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleOpenCreate = () => {
    setEditingAssignment(null);
    setModalOpen(true);
  };

  const handleOpenEdit = async (assignment) => {
    setError('');
    try {
      const res = await assignmentApi.getById(assignment.id);
      setEditingAssignment(res.assignment);
      setModalOpen(true);
    } catch (err) {
      setError(err?.message || 'Unable to load assignment for editing');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">
            Manage Assignments
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Create, edit, and monitor submission statistics across all assignments.
          </p>
        </div>
        <Button onClick={handleOpenCreate}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          Create Assignment
        </Button>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {/* Toolbar */}
      <div className="bg-surface rounded-xl border border-border-subtle p-3 flex flex-col md:flex-row gap-3 md:items-center justify-between">
        <div className="relative md:w-72">
          <Search
            className="w-4 h-4 text-ink-muted absolute left-3 top-3 pointer-events-none"
            aria-hidden="true"
          />
          <Input
            aria-label="Search assignments by title"
            placeholder="Search by title..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <Select
            aria-label="Filter by target type"
            value={targetFilter}
            onChange={(e) => {
              setTargetFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Target Types' },
              { value: 'all_students', label: 'All Students' },
              { value: 'specific_groups', label: 'Specific Groups' },
            ]}
            className="sm:w-44"
          />
          <Select
            aria-label="Sort assignments"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            options={[
              { value: 'due_asc', label: 'Due: Earliest first' },
              { value: 'due_desc', label: 'Due: Latest first' },
              { value: 'created_desc', label: 'Created: Newest first' },
            ]}
            className="sm:w-48"
          />
        </div>
      </div>

      {/* Assignments List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-24 w-full" />
          ))}
        </div>
      ) : paginated.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No assignments found"
          description={
            assignments.length === 0
              ? 'Create your first assignment to distribute it to students.'
              : 'No assignments match your current search or filter.'
          }
          action={
            assignments.length === 0 && (
              <Button size="sm" onClick={handleOpenCreate}>
                <Plus className="w-4 h-4" aria-hidden="true" />
                Create Assignment
              </Button>
            )
          }
        />
      ) : (
        <div className="bg-surface rounded-xl border border-border-subtle shadow-[0_1px_2px_rgba(15,23,42,0.03)] divide-y divide-border-subtle">
            {paginated.map((asgn) => {
            const stats = statsMap.get(asgn.id);
            const pct = stats ? Number(stats.confirmation_percentage) || 0 : 0;
            return (
              <article
                key={asgn.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-hover/60 transition-colors"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/admin/assignments/${asgn.id}`}
                      className="font-display text-sm font-semibold text-ink hover:underline decoration-primary decoration-2 underline-offset-4"
                    >
                      {asgn.title}
                    </Link>
                    <Badge tone="neutral">
                      {TARGET_TYPE_LABELS[asgn.target_type] || asgn.target_type}
                    </Badge>
                    {asgn.target_groups?.map((g) => (
                      <Badge key={g.id} tone="brand">
                        {g.name}
                      </Badge>
                    ))}
                  </div>

                  {asgn.description && (
                    <p className="text-xs text-ink-muted line-clamp-1">
                      {asgn.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted pt-0.5 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      Due {formatDateTime(asgn.due_date)}
                    </span>
                    {stats && (
                      <span className="inline-flex items-center gap-2">
                        <span>
                          <strong className="text-ink">
                            {stats.confirmed_count}/{stats.total_targeted_students}
                          </strong>{' '}
                          confirmed ({formatPercentage(pct)})
                        </span>
                        {stats.late_count > 0 && (
                          <span className="text-danger font-medium">
                            · {stats.late_count} late
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleOpenEdit(asgn)}
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit
                  </Button>
                  <Link to={`/admin/assignments/${asgn.id}`}>
                    <Button size="sm" variant="primary">
                      <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                      Analytics
                    </Button>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-1">
          <p className="text-xs text-ink-muted tabular-nums">
            Page {currentPage} of {totalPages} ({filtered.length} total)
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <AssignmentFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialAssignment={editingAssignment}
        onSaved={loadData}
      />
    </div>
  );
}
