/*
# Create attendance and work_progress tables

1. New Tables
- `attendance` — one record per user per day
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the signed-in user, references auth.users)
  - `date` (date, not null — the attendance day)
  - `status` (text, not null — 'present', 'remote', 'half_day', or 'leave')
  - `check_in` (timestamptz, nullable — when the user checked in)
  - `check_out` (timestamptz, nullable — when the user checked out)
  - `notes` (text, nullable)
  - `created_at`, `updated_at` (timestamptz)
  - unique constraint on (user_id, date) so each user has at most one record per day
- `work_progress` — daily progress reports
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the signed-in user, references auth.users)
  - `date` (date, not null — the report day)
  - `tasks_done` (text, not null — what was accomplished)
  - `hours_worked` (numeric, not null, default 8)
  - `blockers` (text, nullable — anything blocking progress)
  - `created_at`, `updated_at` (timestamptz)

2. Security
- Enable RLS on both tables.
- Grant SELECT, INSERT, UPDATE, DELETE to `authenticated` only (app requires sign-in).
- Owner-scoped CRUD: each authenticated user can only access their own rows via auth.uid().
- Four separate policies per table (select / insert / update / delete), scoped TO authenticated.
- Indexes on (user_id, date) for fast lookups.
*/

CREATE TABLE IF NOT EXISTS attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  date date NOT NULL,
  status text NOT NULL DEFAULT 'present' CHECK (status IN ('present', 'remote', 'half_day', 'leave')),
  check_in timestamptz,
  check_out timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, date)
);

CREATE TABLE IF NOT EXISTS work_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  date date NOT NULL,
  tasks_done text NOT NULL,
  hours_worked numeric(4,1) NOT NULL DEFAULT 8 CHECK (hours_worked >= 0 AND hours_worked <= 24),
  blockers text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_attendance_user_date ON attendance (user_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_work_progress_user_date ON work_progress (user_id, date DESC);

ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_progress ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON attendance TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON work_progress TO authenticated;

DROP POLICY IF EXISTS "select_own_attendance" ON attendance;
CREATE POLICY "select_own_attendance" ON attendance
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_attendance" ON attendance;
CREATE POLICY "insert_own_attendance" ON attendance
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_attendance" ON attendance;
CREATE POLICY "update_own_attendance" ON attendance
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_attendance" ON attendance;
CREATE POLICY "delete_own_attendance" ON attendance
FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_work_progress" ON work_progress;
CREATE POLICY "select_own_work_progress" ON work_progress
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_work_progress" ON work_progress;
CREATE POLICY "insert_own_work_progress" ON work_progress
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_work_progress" ON work_progress;
CREATE POLICY "update_own_work_progress" ON work_progress
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_work_progress" ON work_progress;
CREATE POLICY "delete_own_work_progress" ON work_progress
FOR DELETE TO authenticated USING (auth.uid() = user_id);
