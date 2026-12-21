import { useCallback, useEffect, useMemo, useState } from 'react';
import { Crown, Search, Users } from 'lucide-react';
import { analyticsApi } from '../../api/analyticsApi.js';
import { groupApi } from '../../api/groupApi.js';
import { formatDate, formatPercentage } from '../../utils/formatters.js';
import {
  Alert,
  Badge,
  Card,
  EmptyState,
  Input,
  Skeleton,
} from '../../components/ui/index.js';

export default function AdminGroupsPage() {
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [selectedStats, setSelectedStats] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const selectGroup = useCallback(async (groupItem) => {
    setSelectedStats(groupItem);
    setLoadingDetail(true);
    try {
      const res = await groupApi.getById(groupItem.group_id);
      setSelectedGroup(res.group);
    } catch (err) {
      setError(err?.message || 'Unable to load group details');
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  const loadGroups = useCallback(async () => {
    setLoadingList(true);
    setError('');
    try {
      const [analyticsRes, listRes] = await Promise.all([
        analyticsApi.groups(),
        groupApi.list(),
      ]);
      const creatorMap = new Map(
        (listRes.groups || []).map((g) => [g.id, g.creator_name])
      );
      const merged = (analyticsRes.groups || []).map((g) => ({
        ...g,
        creator_name: creatorMap.get(g.group_id) || '—',
      }));
      setGroups(merged);
      if (merged.length > 0) {
        await selectGroup(merged[0]);
      } else {
        setSelectedGroup(null);
        setSelectedStats(null);
      }
    } catch (err) {
      setError(err?.message || 'Failed to load groups directory');
    } finally {
      setLoadingList(false);
    }
  }, [selectGroup]);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.group_name?.toLowerCase().includes(q) ||
        g.creator_name?.toLowerCase().includes(q)
    );
  }, [groups, searchQuery]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">
            Groups Directory
          </h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Read-only overview of student-created groups, members, and submission progress.
          </p>
        </div>

        <div className="relative sm:w-64">
          <Search
            className="w-4 h-4 text-ink-muted absolute left-3 top-3 pointer-events-none"
            aria-hidden="true"
          />
          <Input
            aria-label="Search groups"
            placeholder="Search groups or leaders..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {loadingList ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Skeleton className="h-64 w-full lg:col-span-4" />
          <Skeleton className="h-64 w-full lg:col-span-8" />
        </div>
      ) : groups.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No student groups yet"
          description="Groups created by students will appear here for read-only monitoring."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Groups List */}
          <Card
            title={`Groups (${filteredGroups.length})`}
            className="lg:col-span-4"
            bodyClassName="p-2.5"
          >
            {filteredGroups.length === 0 ? (
              <p className="text-sm text-ink-muted p-3">No matching groups.</p>
            ) : (
              <ul className="space-y-1" aria-label="Groups directory list">
                {filteredGroups.map((grp) => {
                  const active = selectedGroup?.id === grp.group_id;
                  return (
                    <li key={grp.group_id}>
                      <button
                        type="button"
                        onClick={() => selectGroup(grp)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          active
                            ? 'bg-accent border-accent-border text-ink'
                            : 'bg-surface border-transparent hover:bg-hover text-ink'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {grp.group_name}
                          </p>
                          <p className="text-xs text-ink-muted truncate">
                            Leader: {grp.creator_name} · {grp.member_count} member
                            {grp.member_count === 1 ? '' : 's'}
                          </p>
                        </div>
                        <Badge tone={active ? 'brand' : 'neutral'}>
                          {formatPercentage(grp.confirmation_percentage)}
                        </Badge>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {/* Group Detail (Read-Only) */}
          <div className="lg:col-span-8">
            {loadingDetail || !selectedGroup ? (
              <Skeleton className="h-72 w-full" />
            ) : (
              <Card
                title={selectedGroup.name}
                subtitle={`Created ${formatDate(selectedGroup.created_at)} · Leader: ${selectedStats?.creator_name || '—'}`}
                action={<Badge tone="neutral" dot>Read-Only</Badge>}
              >
                <div className="space-y-5">
                  {selectedStats && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="rounded-lg border border-border-subtle bg-muted/50 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                          Applicable
                        </p>
                        <p className="font-display text-lg font-bold text-ink tabular-nums mt-0.5">
                          {selectedStats.applicable_assignments_count}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border-subtle bg-muted/50 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                          Confirmed
                        </p>
                        <p className="font-display text-lg font-bold text-success tabular-nums mt-0.5">
                          {selectedStats.confirmed_count}/
                          {selectedStats.expected_confirmations}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border-subtle bg-muted/50 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                          On Time
                        </p>
                        <p className="font-display text-lg font-bold text-ink tabular-nums mt-0.5">
                          {selectedStats.on_time_count}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border-subtle bg-muted/50 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                          Late
                        </p>
                        <p className="font-display text-lg font-bold text-danger tabular-nums mt-0.5">
                          {selectedStats.late_count}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Members ({selectedGroup.members?.length || 0})
                    </h3>
                    <ul className="divide-y divide-border-subtle border border-border-subtle rounded-lg">
                      {selectedGroup.members?.map((m) => (
                        <li
                          key={m.user_id}
                          className="px-4 py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium text-ink truncate">
                                {m.name}
                              </p>
                              {m.role_in_group === 'leader' && (
                                <Badge tone="brand">
                                  <Crown
                                    className="w-3 h-3"
                                    aria-hidden="true"
                                  />
                                  Leader
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-ink-muted truncate">
                              {m.email}
                              {m.student_code && (
                                <span className="ml-2 font-mono text-ink-muted">
                                  {m.student_code}
                                </span>
                              )}
                            </p>
                          </div>
                          <span className="text-xs text-ink-muted shrink-0 tabular-nums">
                            Joined {formatDate(m.joined_at)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
