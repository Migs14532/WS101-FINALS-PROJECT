"use client";

import {
  NotesIcon,
  PencilIcon,
  RefreshIcon,
  TrashIcon,
} from "@/components/icons";
import type { Note } from "@/lib/notes-api";
import type { Project } from "@/lib/projects-api";
import type { Subject } from "@/lib/subjects-api";
import type { Task } from "@/lib/tasks-api";

function subjectLabel(
  subjects: Subject[],
  id: string | null
): string {
  if (id === null) return "Not linked";
  const subject = subjects.find((item) => item.id === id);
  if (!subject) return "Subject unavailable";
  return `${subject.code} — ${subject.name}`;
}

function projectLabel(projects: Project[], id: string | null): string {
  if (id === null) return "Not linked";
  const project = projects.find((item) => item.id === id);
  if (!project) return "Project unavailable";
  return project.name;
}

function taskLabel(tasks: Task[], id: string | null): string {
  if (id === null) return "Not linked";
  const task = tasks.find((item) => item.id === id);
  if (!task) return "Task unavailable";
  return task.title;
}

export function NoteList({
  notes,
  subjects,
  projects,
  tasks,
  loaded,
  loading,
  busy,
  onEdit,
  onDelete,
  onRefresh,
}: {
  notes: Note[];
  subjects: Subject[];
  projects: Project[];
  tasks: Task[];
  loaded: boolean;
  loading: boolean;
  busy: boolean;
  onEdit: (note: Note) => void;
  onDelete: (note: Note) => void;
  onRefresh: () => void;
}) {
  const countLabel = notes.length === 1 ? "1 note" : `${notes.length} notes`;

  return (
    <section
      aria-labelledby="note-list-heading"
      aria-busy={loading}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div>
          <h2
            id="note-list-heading"
            className="text-base font-semibold text-slate-900"
          >
            All notes
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {loading ? "Loading notes…" : !loaded ? "Notes unavailable" : countLabel}
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={busy || loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          <RefreshIcon className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="space-y-3 p-5">
          <div className="h-14 rounded-xl bg-slate-100" />
          <div className="h-14 rounded-xl bg-slate-100" />
          <div className="h-14 rounded-xl bg-slate-100" />
        </div>
      ) : !loaded ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <RefreshIcon className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            Could not load notes
          </h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
            The note list could not be loaded. Existing notes were not removed.
            Try again.
          </p>
          <button
            type="button"
            onClick={onRefresh}
            disabled={busy}
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            Retry
          </button>
        </div>
      ) : notes.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <NotesIcon className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            No notes yet
          </h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
            Use the Create Note button above to write the first note.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Notes</caption>
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Note
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Subject
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Project
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Task
                  </th>
                  <th
                    scope="col"
                    className="px-5 py-3 text-right font-semibold"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {notes.map((note) => (
                  <tr key={note.id}>
                    <td className="max-w-xs px-5 py-4">
                      <p className="font-semibold text-slate-900">{note.title}</p>
                      <p
                        className="mt-1 truncate text-xs text-slate-500"
                        title={note.content}
                      >
                        {note.content}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {subjectLabel(subjects, note.subject_id)}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {projectLabel(projects, note.project_id)}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {taskLabel(tasks, note.task_id)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(note)}
                          disabled={busy}
                          aria-label={`Edit ${note.title}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(note)}
                          disabled={busy}
                          aria-label={`Delete ${note.title}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-200 md:hidden">
            {notes.map((note) => (
              <article key={note.id} className="px-5 py-4">
                <h3 className="font-semibold text-slate-900">{note.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {note.content}
                </p>
                <dl className="mt-3 space-y-1 text-xs text-slate-500">
                  <div className="flex gap-2">
                    <dt className="font-semibold">Subject:</dt>
                    <dd>{subjectLabel(subjects, note.subject_id)}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-semibold">Project:</dt>
                    <dd>{projectLabel(projects, note.project_id)}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-semibold">Task:</dt>
                    <dd>{taskLabel(tasks, note.task_id)}</dd>
                  </div>
                </dl>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(note)}
                    disabled={busy}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
                  >
                    <PencilIcon className="h-4 w-4" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(note)}
                    disabled={busy}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
                  >
                    <TrashIcon className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
