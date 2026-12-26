import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import { submissionApi } from '../../api/submissionApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime } from '../../utils/formatters.js';
import { Alert, Button, Card, Modal } from '../ui/index.js';
import TimelinessBadge from './TimelinessBadge.jsx';

export default function TwoStepConfirmCard({
  assignmentId,
  confirmation,
  onUpdated,
}) {
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionStatus, setActionStatus] = useState('idle');
  const [error, setError] = useState('');
  const { showToast } = useToast();
  const statusTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    };
  }, []);

  const status = confirmation?.status || 'not_started';

  const handleStart = async () => {
    setError('');
    setSubmitting(true);
    setActionStatus('loading');
    try {
      await submissionApi.start(assignmentId, {});
      setActionStatus('success');
      showToast({
        title: 'Step 1 completed',
        description: 'Complete Step 2 to lock in your final submission.',
        variant: 'info',
      });
      await new Promise((r) => {
        statusTimerRef.current = setTimeout(r, 320);
      });
      setActionStatus('idle');
      await onUpdated?.();
    } catch (err) {
      setActionStatus('error');
      setError(err?.message || 'Unable to start confirmation');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async () => {
    setError('');
    setSubmitting(true);
    setActionStatus('loading');
    try {
      await submissionApi.confirm(assignmentId);
      setActionStatus('success');
      await new Promise((r) => {
        statusTimerRef.current = setTimeout(r, 320);
      });
      setConfirmModalOpen(false);
      setActionStatus('idle');
      showToast({
        title: 'Submission confirmed',
        description: 'Your confirmation timestamp has been recorded.',
        variant: 'success',
      });
      await onUpdated?.();
    } catch (err) {
      setActionStatus('error');
      setError(err?.message || 'Unable to confirm submission');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card
      title="Submission Confirmation"
      subtitle="Two-step confirmation after uploading your work to OneDrive"
      action={
        <TimelinessBadge
          status={status}
          isLate={Boolean(confirmation?.is_late)}
        />
      }
    >
      <div className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        {status === 'not_started' && (
          <div className="space-y-4">
            <p className="text-sm text-ink-muted">
              Once you have uploaded your assignment files to the OneDrive link above, initiate the two-step confirmation process below.
            </p>
            <Button onClick={handleStart} loading={submitting} status={actionStatus}>
              Step 1: Start Confirmation
            </Button>
          </div>
        )}

        {status === 'pending_confirm' && (
          <div className="space-y-4">
            <Alert variant="warning" title="Step 1 completed — Final confirmation required">
              Initiated on {formatDateTime(confirmation.step1_initiated_at)}. Please review your OneDrive upload before completing the final step.
            </Alert>
            <Button onClick={() => setConfirmModalOpen(true)} loading={submitting}>
              Step 2: Confirm Final Submission
            </Button>
          </div>
        )}

        {status === 'confirmed' && (
          <div className="rounded-lg border border-success-border bg-success-bg p-4 space-y-2">
            <div className="flex items-center gap-2 text-success font-medium text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Submission confirmed ({confirmation.is_late ? 'Late' : 'On Time'})
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-ink-muted pt-1">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Initiated: {formatDateTime(confirmation.step1_initiated_at)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Confirmed: {formatDateTime(confirmation.confirmed_at)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={confirmModalOpen}
        onClose={() => !submitting && setConfirmModalOpen(false)}
        title="Confirm Final Submission"
        description="This action is permanent and cannot be undone."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setConfirmModalOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button onClick={handleConfirm} loading={submitting} status={actionStatus}>
              Yes, Confirm Submission
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3 text-sm text-ink-muted">
          <ShieldAlert
            className="w-5 h-5 text-warning shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p>
            By confirming, you attest that your assignment has been uploaded to the OneDrive folder. Once confirmed, your submission timestamp is locked and cannot be reversed.
          </p>
        </div>
      </Modal>
    </Card>
  );
}
