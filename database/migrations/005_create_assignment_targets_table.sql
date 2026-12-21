-- Migration 005: Create assignment_targets table

CREATE TABLE IF NOT EXISTS assignment_targets (
  id SERIAL PRIMARY KEY,
  assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_assignment_targets_assignment_group UNIQUE (assignment_id, group_id)
);

CREATE INDEX IF NOT EXISTS idx_assignment_targets_assignment_id ON assignment_targets (assignment_id);
CREATE INDEX IF NOT EXISTS idx_assignment_targets_group_id ON assignment_targets (group_id);
