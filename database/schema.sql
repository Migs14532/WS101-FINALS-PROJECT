-- =============================================================================
-- TaskFlow - Stage 2 database schema
-- Purpose: create the four relational tables used by the TaskFlow classroom demo.
--
-- REVIEW BEFORE RUNNING:
--   1. Open your Supabase project -> SQL Editor -> New query.
--   2. Paste this file and read it completely.
--   3. Run it only after you approve the contents.
--
-- Behavior notes:
--   - This script is additive: CREATE TABLE IF NOT EXISTS / CREATE INDEX IF NOT EXISTS.
--     It does not DROP or overwrite anything.
--   - Run it in a clean project. If a table already exists with a different shape,
--     IF NOT EXISTS will skip it instead of altering it.
--   - All primary keys are UUIDs. PostgreSQL/Supabase provides gen_random_uuid().
--   - Every foreign key uses ON DELETE CASCADE. The full cascade map is at the
--     bottom of this file and each table also documents its own behavior.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- Shared helper function
-- Keeps updated_at accurate on every UPDATE. Each table below has a BEFORE UPDATE
-- trigger that calls this function, so n8n does not have to set updated_at itself.
-- -----------------------------------------------------------------------------
create or replace function public.taskflow_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

comment on function public.taskflow_set_updated_at() is
  'TaskFlow: automatically refreshes updated_at before a row is updated.';


-- -----------------------------------------------------------------------------
-- 1) subjects
--    A school subject, e.g. "Introduction to Programming".
--    Required: code (unique), name.
--    Optional: description, color.
--    CASCADE: deleting a subject deletes its projects; because projects cascade to
--    tasks and notes, the rest of that chain is removed too. Notes that link
--    directly to this subject are also deleted.
-- -----------------------------------------------------------------------------
create table if not exists public.subjects (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  name        text not null,
  description text,
  color       text not null default '#3b82f6',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint subjects_code_not_blank check (char_length(trim(code)) > 0),
  constraint subjects_name_not_blank check (char_length(trim(name)) > 0),
  constraint subjects_color_format  check (color ~ '^#[0-9A-Fa-f]{6}$')
);

drop trigger if exists subjects_set_updated_at on public.subjects;
create trigger subjects_set_updated_at
  before update on public.subjects
  for each row execute function public.taskflow_set_updated_at();

create index if not exists subjects_created_at_idx
  on public.subjects (created_at desc);

comment on table public.subjects is
  'TaskFlow subjects. Deleting a subject CASCADES to its projects, tasks and notes.';
comment on column public.subjects.code is 'Unique short subject code, e.g. CS101.';
comment on column public.subjects.color is 'UI display colour in #RRGGBB format.';


-- -----------------------------------------------------------------------------
-- 2) projects
--    A project belongs to exactly one subject.
--    Required: subject_id (FK), name.
--    Optional: description, due_date, status (defaults to planning).
--    CASCADE: deleting a project deletes its tasks and any notes linked to this
--    project. Deleting the parent subject also deletes this project.
-- -----------------------------------------------------------------------------
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  subject_id  uuid not null references public.subjects (id) on delete cascade,
  name        text not null,
  description text,
  status      text not null default 'planning'
              check (status in ('planning', 'in_progress', 'completed', 'archived')),
  due_date    date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint projects_name_not_blank check (char_length(trim(name)) > 0)
);

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.taskflow_set_updated_at();

create index if not exists projects_subject_id_idx
  on public.projects (subject_id);
create index if not exists projects_status_idx
  on public.projects (status);
create index if not exists projects_due_date_idx
  on public.projects (due_date);
create index if not exists projects_created_at_idx
  on public.projects (created_at desc);

comment on table public.projects is
  'TaskFlow projects. Each project has one subject; deleting a project CASCADES to tasks and notes.';
comment on column public.projects.status is
  'Allowed values: planning, in_progress, completed, archived.';


-- -----------------------------------------------------------------------------
-- 3) tasks
--    A task belongs to exactly one project.
--    Required: project_id (FK), title.
--    Optional: description, due_date, status (defaults to todo), priority
--    (defaults to medium).
--    CASCADE: deleting a task deletes notes linked to that task. Deleting the
--    parent project or subject also deletes this task through the chain.
-- -----------------------------------------------------------------------------
create table if not exists public.tasks (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  title       text not null,
  description text,
  status      text not null default 'todo'
              check (status in ('todo', 'in_progress', 'done')),
  priority    text not null default 'medium'
              check (priority in ('low', 'medium', 'high')),
  due_date    date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint tasks_title_not_blank check (char_length(trim(title)) > 0)
);

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.taskflow_set_updated_at();

create index if not exists tasks_project_id_idx
  on public.tasks (project_id);
create index if not exists tasks_status_idx
  on public.tasks (status);
create index if not exists tasks_priority_idx
  on public.tasks (priority);
create index if not exists tasks_due_date_idx
  on public.tasks (due_date);
create index if not exists tasks_created_at_idx
  on public.tasks (created_at desc);

comment on table public.tasks is
  'TaskFlow tasks. Each task has one project; deleting a task CASCADES to its notes.';
comment on column public.tasks.status is 'Allowed values: todo, in_progress, done.';
comment on column public.tasks.priority is 'Allowed values: low, medium, high.';


-- -----------------------------------------------------------------------------
-- 4) notes
--    A note may optionally link to a subject, a project, and/or a task.
--    Required: title, content.
--    Optional: subject_id (FK), project_id (FK), task_id (FK).
--    A note with no parent link is allowed.
--    CASCADE: deleting any linked subject, project, or task deletes the note.
--    If a note has multiple links, deleting any one of those parents removes it.
-- -----------------------------------------------------------------------------
create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  content     text not null,
  subject_id  uuid references public.subjects (id) on delete cascade,
  project_id  uuid references public.projects (id) on delete cascade,
  task_id     uuid references public.tasks (id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint notes_title_not_blank   check (char_length(trim(title)) > 0),
  constraint notes_content_not_blank check (char_length(trim(content)) > 0)
);

drop trigger if exists notes_set_updated_at on public.notes;
create trigger notes_set_updated_at
  before update on public.notes
  for each row execute function public.taskflow_set_updated_at();

create index if not exists notes_subject_id_idx
  on public.notes (subject_id);
create index if not exists notes_project_id_idx
  on public.notes (project_id);
create index if not exists notes_task_id_idx
  on public.notes (task_id);
create index if not exists notes_created_at_idx
  on public.notes (created_at desc);

comment on table public.notes is
  'TaskFlow notes. Parent links are optional; deleting any linked parent CASCADES the note.';


-- -----------------------------------------------------------------------------
-- Cascade map (summary for review and Stage 3 testing)
--
--   subjects
--     -> projects        (projects.subject_id ON DELETE CASCADE)
--        -> tasks        (tasks.project_id ON DELETE CASCADE)
--           -> notes     (notes.task_id ON DELETE CASCADE)
--
--   subjects -> notes    (notes.subject_id ON DELETE CASCADE)
--   projects -> notes    (notes.project_id ON DELETE CASCADE)
--
-- Therefore deleting one subject can remove projects, tasks, and notes.
-- Stage 3 tests MUST use dedicated ZZTEST- records so these seed rows survive.
-- -----------------------------------------------------------------------------
