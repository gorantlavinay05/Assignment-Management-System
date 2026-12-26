import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, ExternalLink, Users } from 'lucide-react';
import { assignmentApi } from '../../api/assignmentApi.js';
import { submissionApi } from '../../api/submissionApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { TARGET_TYPE_LABELS } from '../../utils/constants.js';
import {
  formatDateTime,
  isSafeOneDriveUrl,
} from '../../utils/formatters.js';
import {
  Alert,
  Badge,
  Button,
  Card,
  Skeleton,
} from '../../components/ui/index.js';
import TwoStepConfirmCard from '../../components/submissions/TwoStepConfirmCard.jsx';
import GroupProgressBar from '../../components/submissions/GroupProgressBar.jsx';

export default function StudentAssignmentDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [assignment, setAssignment] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [groupProgress, setGroupProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ackError, setAckError] = useState('');
  const [acknowledgingGroupId, setAcknowledgingGroupId] = useState(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [asgnRes, confRes] = await Promise.all([
        assignmentApi.getById(id),
        submissionApi.getStatus(id),
      ]);
      setAssignment(asgnRes.assignment);
      setConfirmation(confRes.confirmation);
      setGroupProgress(confRes.group_progress || []);
    } catch (err) {
      setError(err?.message || 'Unable to load assignment details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const refreshConfirmation = async () => {
    const confRes = await submissionApi.getStatus(id);
    setConfirmation(confRes.confirmation);
    setGroupProgress(confRes.group_progress || []);
  };

  const handleAcknowledgeGroup = async (groupId) => {
    setAckError('');
    setAcknowledgingGroupId(groupId);
    try {
      await submissionApi.acknowledgeGroup(id, groupId);
      showToast({
        title: 'Group submission acknowledged',
        description: 'All group members now reflect the acknowledged status.',
        variant: 'success',
      });
      await refreshConfirmation();
    } catch (err) {
      setAckError(err?.message || 'Unable to acknowledge group submission');
    } finally {
      setAcknowledgingGroupId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (error || !assignment) {
    return (
      <div className="space-y-4">
        <Link to="/student/assignments">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Assignments
          </Button>
        </Link>
        <Alert variant="error">{error || 'Assignment not found'}</Alert>
      </div>
    );
  }

  const safeLink = isSafeOneDriveUrl(assignment.onedrive_link);

  return (
    <div className="space-y-6">
      <div>
        <Link to="/student/assignments" className="inline-block mb-3">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Assignments
          </Button>
        </Link>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          {assignment.title}
        </h1>
        <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-4 h-4" aria-hidden="true" />
            Due {formatDateTime(assignment.due_date)}
          </span>
          <Badge tone="neutral">
            <Users className="w-3 h-3 mr-1" aria-hidden="true" />
            {TARGET_TYPE_LABELS[assignment.target_type] || assignment.target_type}
          </Badge>
          {assignment.target_groups?.map((grp) => (
            <Badge key={grp.id} tone="brand">
              {grp.name}
            </Badge>
          ))}
        </div>
      </div>

      <Card title="Assignment Instructions & Resource">
        <div className="space-y-4">
          <p className="text-sm text-ink whitespace-pre-line">
            {assignment.description || 'No additional instructions provided.'}
          </p>

          <div className="pt-2">
            {safeLink ? (
              <a
                href={assignment.onedrive_link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors shadow-xs"
              >
                Open Assignment Resource Link
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            ) : (
              <Alert variant="warning">
                The attached resource link could not be verified as a valid HTTPS Google Drive, Google Docs, OneDrive, or SharePoint URL.
              </Alert>
            )}
          </div>
        </div>
      </Card>

      <TwoStepConfirmCard
        assignmentId={assignment.id}
        confirmation={confirmation}
        onUpdated={refreshConfirmation}
      />

      {groupProgress.length > 0 && (
        <Card
          title="Group Submission Progress"
          subtitle="Live confirmation progress for your groups on this assignment"
        >
          <div className="space-y-4">
            {ackError && <Alert variant="error">{ackError}</Alert>}
            {groupProgress.map((grp) => (
              <GroupProgressBar
                key={grp.group_id}
                group={grp}
                onAcknowledge={handleAcknowledgeGroup}
                acknowledgingGroupId={acknowledgingGroupId}
              />
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
