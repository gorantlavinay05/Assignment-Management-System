import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, ClipboardList, Search, Users } from 'lucide-react';
import { TARGET_TYPE_LABELS } from '../../utils/constants.js';
import {
  formatDateTime,
  getDeadlineUrgency,
} from '../../utils/formatters.js';
import { fetchAssignmentsWithConfirmations } from '../../utils/studentData.js';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Input,
  Select,
  Skeleton,
} from '../../components/ui/index.js';
import TimelinessBadge from '../../components/submissions/TimelinessBadge.jsx';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'late', label: 'Late' },
];

const PAGE_SIZE = 6;

export default function StudentAssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAssignmentsWithConfirmations();
      setAssignments(data);
    } catch (err) {
      setError(err?.message || 'Failed to load assignments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  const filteredAssignments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return assignments
      .filter((a) => {
        const status = a.confirmation?.status || 'not_started';
        const isLate = Boolean(a.confirmation?.is_late);

        if (activeFilter === 'pending' && status === 'confirmed') return false;
        if (activeFilter === 'confirmed' && status !== 'confirmed') return false;
        if (activeFilter === 'late' && !(status === 'confirmed' && isLate)) {
          return false;
        }

        if (query) {
          const titleMatch = a.title?.toLowerCase().includes(query);
          const descMatch = a.description?.toLowerCase().includes(query);
          if (!titleMatch && !descMatch) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = new Date(a.due_date) - new Date(b.due_date);
        return sortOrder === 'asc' ? diff : -diff;
      });
  }, [assignments, activeFilter, searchQuery, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredAssignments.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedAssignments = filteredAssignments.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleFilterChange = (filterKey) => {
    setActiveFilter(filterKey);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          Assignments
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          View all assignments applicable to you or your groups.
        </p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {/* Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filter assignments by status"
          className="inline-flex flex-wrap gap-1.5 bg-surface p-1 rounded-lg border border-border-subtle"
        >
          {FILTERS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeFilter === tab.key}
              onClick={() => handleFilterChange(tab.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                activeFilter === tab.key
                  ? 'bg-primary text-primary-fg font-semibold'
                  : 'text-ink-muted hover:text-ink hover:bg-hover'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
          <div className="relative sm:w-64">
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3 top-3 pointer-events-none"
              aria-hidden="true"
            />
            <Input
              aria-label="Search assignments"
              placeholder="Search assignments..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="pl-9"
            />
          </div>
          <Select
            aria-label="Sort assignments by due date"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            options={[
              { value: 'asc', label: 'Due date: Earliest first' },
              { value: 'desc', label: 'Due date: Latest first' },
            ]}
            className="sm:w-48"
          />
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-surface rounded-xl border border-border-subtle p-6 space-y-3"
            >
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : paginatedAssignments.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No matching assignments"
          description={
            assignments.length === 0
              ? 'No assignments have been posted for you yet.'
              : 'Try adjusting your search or status filter.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {paginatedAssignments.map((asgn) => {
            const urgency = getDeadlineUrgency(
              asgn.due_date,
              asgn.confirmation?.status
            );
            return (
              <article
                key={asgn.id}
                className="bg-surface rounded-xl border border-border-subtle p-6 flex flex-col justify-between gap-4 hover:border-ink-muted/40 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-base font-semibold text-ink">
                      {asgn.title}
                    </h2>
                    <TimelinessBadge
                      status={asgn.confirmation?.status}
                      isLate={asgn.confirmation?.is_late}
                    />
                  </div>

                  {asgn.description && (
                    <p className="text-sm text-ink-muted line-clamp-2">
                      {asgn.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      Due {formatDateTime(asgn.due_date)}
                    </span>
                    {urgency === 'overdue' && <Badge tone="danger">Overdue</Badge>}
                    {urgency === 'approaching' && (
                      <Badge tone="warning">Due soon</Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <Badge tone="neutral">
                      <Users className="w-3 h-3 mr-1" aria-hidden="true" />
                      {TARGET_TYPE_LABELS[asgn.target_type] || asgn.target_type}
                    </Badge>
                    {asgn.target_groups?.map((grp) => (
                      <Badge key={grp.id} tone="brand">
                        {grp.name}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-border-subtle flex justify-end">
                  <Link to={`/student/assignments/${asgn.id}`}>
                    <Button size="sm" variant="secondary">
                      View Details
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-ink-muted">
            Page {currentPage} of {totalPages} ({filteredAssignments.length} total)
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
    </div>
  );
}
