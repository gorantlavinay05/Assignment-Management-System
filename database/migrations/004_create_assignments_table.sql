-- Migration 004: Create assignments table

CREATE TABLE IF NOT EXISTS assignments (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  due_date TIMESTAMPTZ NOT NULL,
  onedrive_link TEXT NOT NULL,
  target_type VARCHAR(20) NOT NULL DEFAULT 'all_students' CHECK (target_type IN ('all_students', 'specific_groups')),
  created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assignments_created_by ON assignments (created_by);
CREATE INDEX IF NOT EXISTS idx_assignments_target_type ON assignments (target_type);
CREATE INDEX IF NOT EXISTS idx_assignments_due_date ON assignments (due_date);

DROP TRIGGER IF EXISTS trg_assignments_updated_at ON assignments;
CREATE TRIGGER trg_assignments_updated_at
BEFORE UPDATE ON assignments
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
