-- Migration 006: Create submission_confirmations table

CREATE TABLE IF NOT EXISTS submission_confirmations (
  id SERIAL PRIMARY KEY,
  assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending_confirm' CHECK (status IN ('pending_confirm', 'confirmed')),
  step1_initiated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  confirmed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_submission_confirmations_assignment_student UNIQUE (assignment_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_submission_confirmations_assignment_id ON submission_confirmations (assignment_id);
CREATE INDEX IF NOT EXISTS idx_submission_confirmations_student_id ON submission_confirmations (student_id);
CREATE INDEX IF NOT EXISTS idx_submission_confirmations_group_id ON submission_confirmations (group_id);
CREATE INDEX IF NOT EXISTS idx_submission_confirmations_status ON submission_confirmations (status);

DROP TRIGGER IF EXISTS trg_submission_confirmations_updated_at ON submission_confirmations;
CREATE TRIGGER trg_submission_confirmations_updated_at
BEFORE UPDATE ON submission_confirmations
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
