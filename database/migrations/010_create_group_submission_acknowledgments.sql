-- Migration 010: Create group_submission_acknowledgments table

CREATE TABLE IF NOT EXISTS group_submission_acknowledgments (
  id SERIAL PRIMARY KEY,
  assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  acknowledged_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_group_ack_assignment_group UNIQUE (assignment_id, group_id)
);

CREATE INDEX IF NOT EXISTS idx_group_ack_assignment_id ON group_submission_acknowledgments (assignment_id);
CREATE INDEX IF NOT EXISTS idx_group_ack_group_id ON group_submission_acknowledgments (group_id);
