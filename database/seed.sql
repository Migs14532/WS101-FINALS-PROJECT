-- =============================================================================
-- TaskFlow - Stage 2 seed data
-- Purpose: insert SAFE, FICTIONAL sample rows that respect every foreign key.
--
-- REVIEW BEFORE RUNNING:
--   This file is prepared for review only. Do not paste it into Supabase until
--   you have approved it. It is provided so you can check the IDs and links first.
--
-- Safety features:
--   - Wrapped in a single transaction (BEGIN / COMMIT).
--   - Uses fixed UUIDs so relationships are easy to review.
--   - Uses ON CONFLICT (id) DO NOTHING, so re-running will not duplicate rows.
--   - Contains no real, private, or important data.
--
-- Classroom warning:
--   The n8n webhook will be unauthenticated and the Supabase key will bypass RLS.
--   Use test data only. During Stage 3, create separate ZZTEST- records; never
--   delete these seed rows while testing cascades.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- Subjects (parent tables first)
-- -----------------------------------------------------------------------------
insert into public.subjects (id, code, name, description, color)
values
  (
    '11111111-1111-4111-8111-111111111111',
    'CS101',
    'Introduction to Programming',
    'Fictional introductory programming course used for the demo.',
    '#3b82f6'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'MATH201',
    'Discrete Mathematics',
    'Fictional mathematics course focused on logic and sets.',
    '#8b5cf6'
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'DES120',
    'UI/UX Design Basics',
    'Fictional design course for simple web interfaces.',
    '#10b981'
  )
on conflict (id) do nothing;


-- -----------------------------------------------------------------------------
-- Projects (each subject_id points to a subject above)
-- -----------------------------------------------------------------------------
insert into public.projects (id, subject_id, name, description, status, due_date)
values
  (
    'a0000000-0000-4000-8000-000000000001',
    '11111111-1111-4111-8111-111111111111',
    'Todo Console App',
    'Fictional first coding project for CS101.',
    'completed',
    '2026-03-15'
  ),
  (
    'a0000000-0000-4000-8000-000000000002',
    '11111111-1111-4111-8111-111111111111',
    'Final Group Project',
    'Fictional collaborative application project for CS101.',
    'in_progress',
    '2026-05-30'
  ),
  (
    'a0000000-0000-4000-8000-000000000003',
    '22222222-2222-4222-8222-222222222222',
    'Quiz Bowl Prep',
    'Fictional logic practice project for MATH201.',
    'planning',
    '2026-04-20'
  ),
  (
    'a0000000-0000-4000-8000-000000000004',
    '33333333-3333-4333-8333-333333333333',
    'Portfolio Redesign',
    'Fictional design portfolio project for DES120.',
    'in_progress',
    '2026-06-10'
  )
on conflict (id) do nothing;


-- -----------------------------------------------------------------------------
-- Tasks (each project_id points to a project above)
-- -----------------------------------------------------------------------------
insert into public.tasks
  (id, project_id, title, description, status, priority, due_date)
values
  (
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000001',
    'Set up development environment',
    'Fictional setup task for the todo app.',
    'done',
    'low',
    '2026-02-01'
  ),
  (
    'b0000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000001',
    'Implement add/edit/delete',
    'Fictional CRUD implementation task for the todo app.',
    'in_progress',
    'high',
    '2026-03-01'
  ),
  (
    'b0000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000002',
    'Write project documentation',
    'Fictional documentation task for the group project.',
    'todo',
    'medium',
    '2026-05-01'
  ),
  (
    'b0000000-0000-4000-8000-000000000004',
    'a0000000-0000-4000-8000-000000000003',
    'Practice logic problems',
    'Fictional problem-solving task for quiz preparation.',
    'todo',
    'medium',
    '2026-04-01'
  ),
  (
    'b0000000-0000-4000-8000-000000000005',
    'a0000000-0000-4000-8000-000000000004',
    'Create wireframes',
    'Fictional design task for the portfolio redesign.',
    'done',
    'medium',
    '2026-03-20'
  )
on conflict (id) do nothing;


-- -----------------------------------------------------------------------------
-- Notes
-- Parent links are optional. Every non-null ID below points to a row above.
-- -----------------------------------------------------------------------------
insert into public.notes (id, title, content, subject_id, project_id, task_id)
values
  (
    'c0000000-0000-4000-8000-000000000001',
    'Lecture 1 reminders',
    'Fictional note about variables and loops.',
    '11111111-1111-4111-8111-111111111111',
    null,
    null
  ),
  (
    'c0000000-0000-4000-8000-000000000002',
    'Database design notes',
    'Fictional note about tables and relationships.',
    null,
    'a0000000-0000-4000-8000-000000000002',
    null
  ),
  (
    'c0000000-0000-4000-8000-000000000003',
    'Bug list',
    'Fictional note listing a sample bug.',
    null,
    null,
    'b0000000-0000-4000-8000-000000000002'
  ),
  (
    'c0000000-0000-4000-8000-000000000004',
    'Design feedback',
    'Fictional note with feedback on the wireframes.',
    '33333333-3333-4333-8333-333333333333',
    'a0000000-0000-4000-8000-000000000004',
    null
  ),
  (
    'c0000000-0000-4000-8000-000000000005',
    'General reminder',
    'Fictional note with no parent link.',
    null,
    null,
    null
  )
on conflict (id) do nothing;

commit;


-- -----------------------------------------------------------------------------
-- Review-only verification queries (commented out on purpose).
-- Uncomment and run AFTER executing this file if you want to double-check counts.
--
-- select 'subjects' as table_name, count(*) from public.subjects
-- union all select 'projects', count(*) from public.projects
-- union all select 'tasks',    count(*) from public.tasks
-- union all select 'notes',    count(*) from public.notes;
--
-- Expected after a clean first run: 3 subjects, 4 projects, 5 tasks, 5 notes.
-- -----------------------------------------------------------------------------
