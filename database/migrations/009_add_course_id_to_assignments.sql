-- Migration 009: Connect assignments to courses (nullable)

ALTER TABLE assignments
  ADD COLUMN IF NOT EXISTS course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_assignments_course_id ON assignments (course_id);
