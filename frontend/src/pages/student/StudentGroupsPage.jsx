import { useCallback, useEffect, useState } from 'react';
import { Crown, Pencil, Plus, Trash2, UserPlus, Users } from 'lucide-react';
import { groupApi } from '../../api/groupApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { fetchAssignmentsWithConfirmations } from '../../utils/studentData.js';
import { formatDate } from '../../utils/formatters.js';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
} from '../../components/ui/index.js';
import GroupProgressBar from '../../components/submissions/GroupProgressBar.jsx';

export default function StudentGroupsPage() {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [groupAssignments, setGroupAssignments] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Create group modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [creating, setCreating] = useState(false);

  // Rename group
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [renaming, setRenaming] = useState(false);

  // Add member
  const [lookupType, setLookupType] = useState('email');
  const [lookupValue, setLookupValue] = useState('');
  const [addingMember, setAddingMember] = useState(false);

  // Remove member
  const [removingUserId, setRemovingUserId] = useState(null);

  const loadGroupDetail = useCallback(async (groupId) => {
    setLoadingDetail(true);
    try {
      const [detailRes, asgns] = await Promise.all([
        groupApi.getById(groupId),
        fetchAssignmentsWithConfirmations(),
      ]);
      setSelectedGroup(detailRes.group);
      const progressItems = [];
      for (const a of asgns) {
        const match = a.group_progress?.find((gp) => gp.group_id === groupId);
        if (match) {
          progressItems.push({
            assignmentId: a.id,
            title: a.title,
            ...match,
            group_name: a.title,
          });
        }
      }
      setGroupAssignments(progressItems);
    } catch (err) {
      setError(err?.message || 'Unable to load group details');
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  const loadGroups = useCallback(
    async (selectId = null) => {
      setLoadingList(true);
      setError('');
      try {
        const res = await groupApi.list();
        const list = res.groups || [];
        setGroups(list);
        const targetId = selectId || selectedGroup?.id || list[0]?.id;
        if (targetId && list.some((g) => g.id === targetId)) {
          await loadGroupDetail(targetId);
        } else {
          setSelectedGroup(null);
          setGroupAssignments([]);
        }
      } catch (err) {
        setError(err?.message || 'Failed to load groups');
      } finally {
        setLoadingList(false);
      }
    },
    [loadGroupDetail, selectedGroup?.id]
  );

  useEffect(() => {
    loadGroups();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    if (newGroupName.trim().length < 2) {
      setError('Group name must be at least 2 characters');
      return;
    }
    setCreating(true);
    try {
      const res = await groupApi.create({ name: newGroupName.trim() });
      setNewGroupName('');
      setCreateOpen(false);
      setFeedback(`Group "${res.group.name}" created.`);
      await loadGroups(res.group.id);
    } catch (err) {
      setError(err?.message || 'Unable to create group');
    } finally {
      setCreating(false);
    }
  };

  const handleRenameGroup = async (e) => {
    e.preventDefault();
    if (!selectedGroup) return;
    setError('');
    setFeedback('');
    setRenaming(true);
    try {
      const res = await groupApi.update(selectedGroup.id, {
        name: renameValue.trim(),
      });
      setRenameOpen(false);
      setFeedback(`Group renamed to "${res.group.name}".`);
      await loadGroups(selectedGroup.id);
    } catch (err) {
      setError(err?.message || 'Unable to rename group');
    } finally {
      setRenaming(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedGroup || !lookupValue.trim()) return;
    setError('');
    setFeedback('');
    setAddingMember(true);
    try {
      const payload =
        lookupType === 'email'
          ? { email: lookupValue.trim() }
          : { student_code: lookupValue.trim() };
      const res = await groupApi.addMember(selectedGroup.id, payload);
      setLookupValue('');
      setFeedback(`Added ${res.member.name} to the group.`);
      await loadGroups(selectedGroup.id);
    } catch (err) {
      setError(err?.message || 'Unable to add member');
    } finally {
      setAddingMember(false);
    }
  };

  const handleRemoveMember = async (targetUserId, targetName) => {
    if (!selectedGroup) return;
    setError('');
    setFeedback('');
    setRemovingUserId(targetUserId);
    try {
      await groupApi.removeMember(selectedGroup.id, targetUserId);
      setFeedback(`Removed ${targetName} from the group.`);
      await loadGroups(selectedGroup.id);
    } catch (err) {
      setError(err?.message || 'Unable to remove member');
    } finally {
      setRemovingUserId(null);
    }
  };

  const isLeader = Boolean(
    selectedGroup?.members?.some(
      (m) => m.user_id === user?.id && m.role_in_group === 'leader'
    )
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            My Groups
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Create student groups, add teammates by email or student ID, and track progress.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          Create Group
        </Button>
      </div>

      {error && <Alert variant="error">{error}</Alert>}
      {feedback && <Alert variant="success">{feedback}</Alert>}

      {loadingList ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full lg:col-span-2" />
        </div>
      ) : groups.length === 0 ? (
        <EmptyState
          icon={Users}
          title="You are not in any groups yet"
          description="Create a new group to collaborate with classmates or ask a group leader to add you."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Create Your First Group
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Group List */}
          <Card title="Your Groups" bodyClassName="p-3">
            <ul className="space-y-1.5" aria-label="Groups list">
              {groups.map((grp) => {
                const active = selectedGroup?.id === grp.id;
                return (
                  <li key={grp.id}>
                    <button
                      type="button"
                      onClick={() => loadGroupDetail(grp.id)}
                      className={`w-full text-left px-3.5 py-3 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-accent border-accent-border text-ink'
                          : 'bg-surface border-transparent hover:bg-hover text-ink'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">{grp.name}</p>
                        <p className="text-xs text-ink-muted">
                          {grp.member_count} member{grp.member_count === 1 ? '' : 's'}
                        </p>
                      </div>
                      <Badge tone={grp.my_role === 'leader' ? 'brand' : 'neutral'}>
                        {grp.my_role === 'leader' ? 'Leader' : 'Member'}
                      </Badge>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>

          {/* Selected Group Detail */}
          <div className="lg:col-span-2 space-y-6">
            {loadingDetail || !selectedGroup ? (
              <Skeleton className="h-72 w-full" />
            ) : (
              <>
                <Card
                  title={selectedGroup.name}
                  subtitle={`Created ${formatDate(selectedGroup.created_at)}`}
                  action={
                    isLeader && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setRenameValue(selectedGroup.name);
                          setRenameOpen(true);
                        }}
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        Rename
                      </Button>
                    )
                  }
                >
                  <div className="space-y-6">
                    {/* Add Member Form (Leader Only) */}
                    {isLeader && (
                      <form
                        onSubmit={handleAddMember}
                        className="p-4 rounded-lg bg-muted/50 border border-border-subtle space-y-3"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                          Add Teammate
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <Select
                            aria-label="Lookup method"
                            value={lookupType}
                            onChange={(e) => setLookupType(e.target.value)}
                            options={[
                              { value: 'email', label: 'By Email' },
                              { value: 'student_code', label: 'By Student ID' },
                            ]}
                          />
                          <div className="sm:col-span-2 flex gap-2">
                            <div className="flex-1">
                              <Input
                                aria-label="Student email or ID"
                                placeholder={
                                  lookupType === 'email'
                                    ? 'student@university.edu'
                                    : 'STU102'
                                }
                                value={lookupValue}
                                onChange={(e) => setLookupValue(e.target.value)}
                                required
                              />
                            </div>
                            <Button type="submit" loading={addingMember}>
                              <UserPlus className="w-4 h-4" aria-hidden="true" />
                              Add
                            </Button>
                          </div>
                        </div>
                      </form>
                    )}

                    {/* Members List */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                        Members ({selectedGroup.members?.length || 0})
                      </h3>
                      <ul className="divide-y divide-border-subtle border border-border-subtle rounded-lg">
                        {selectedGroup.members?.map((m) => {
                          const canRemove =
                            isLeader &&
                            m.user_id !== selectedGroup.created_by &&
                            m.role_in_group !== 'leader';
                          return (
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
                                        className="w-3 h-3 mr-1"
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
                              {canRemove && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  aria-label={`Remove ${m.name}`}
                                  loading={removingUserId === m.user_id}
                                  onClick={() =>
                                    handleRemoveMember(m.user_id, m.name)
                                  }
                                >
                                  <Trash2
                                    className="w-4 h-4 text-danger"
                                    aria-hidden="true"
                                  />
                                </Button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </Card>

                {groupAssignments.length > 0 && (
                  <Card
                    title="Group Assignment Progress"
                    subtitle="Submission completion across applicable assignments"
                  >
                    <div className="space-y-4">
                      {groupAssignments.map((item) => (
                        <GroupProgressBar key={item.assignmentId} group={item} />
                      ))}
                    </div>
                  </Card>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Create Group Modal */}
      <Modal
        open={createOpen}
        onClose={() => !creating && setCreateOpen(false)}
        title="Create a New Group"
        description="You will automatically be assigned as the group leader."
      >
        <form onSubmit={handleCreateGroup} className="space-y-4">
          <Input
            label="Group name"
            required
            placeholder="e.g., Team Phoenix"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
          />
          <div className="flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={() => setCreateOpen(false)}
              disabled={creating}
            >
              Cancel
            </Button>
            <Button type="submit" loading={creating}>
              Create Group
            </Button>
          </div>
        </form>
      </Modal>

      {/* Rename Group Modal */}
      <Modal
        open={renameOpen}
        onClose={() => !renaming && setRenameOpen(false)}
        title="Rename Group"
      >
        <form onSubmit={handleRenameGroup} className="space-y-4">
          <Input
            label="Group name"
            required
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
          />
          <div className="flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={() => setRenameOpen(false)}
              disabled={renaming}
            >
              Cancel
            </Button>
            <Button type="submit" loading={renaming}>
              Save Name
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
