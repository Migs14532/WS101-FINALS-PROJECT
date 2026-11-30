"use client";

import {
  PencilIcon,
  ProjectsIcon,
  RefreshIcon,
  TrashIcon,
} from "@/components/icons";
import {
  PROJECT_STATUS_LABELS,
  type Project,
  type ProjectStatus,
} from "@/lib/projects-api";
import type { Subject } from "@/lib/subjects-api";

const STATUS_CLASSES: Record<ProjectStatus, string> = {
  planning: "bg-slate-100 text-slate-700",
  in_progress: "bg-blue-100 text-blue-700",
  completed: "bg-emerald-100 text-emerald-700",
  archived: "bg-amber-100 text-amber-700",
};

function subjectLabel(subjects: Subject[], subjectId: string): string {
  const subject = subjects.find((item) => item.id === subjectId);
  if (!subject) return "Subject unavailable";
  return `${subject.code} — ${subject.name}`;
}

function StatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_CLASSES[status]}`}
    >
      {PROJECT_STATUS_LABELS[status]}
    </span>
  );
}

export function ProjectList({
  projects,
  subjects,
  loaded,
  loading,
  busy,
  onEdit,
  onDelete,
  onRefresh,
}: {
  projects: Project[];
  subjects: Subject[];
  loaded: boolean;
  loading: boolean;
  busy: boolean;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
  onRefresh: () => void;
}) {
  const countLabel =
    projects.length === 1 ? "1 project" : `${projects.length} projects`;

  return (
    <section
      aria-labelledby="project-list-heading"
      aria-busy={loading}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div>
          <h2
            id="project-list-heading"
            className="text-base font-semibold text-slate-900"
          >
            All projects
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {loading
              ? "Loading projects…"
              : !loaded
                ? "Projects unavailable"
                : countLabel}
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
            Could not load projects
          </h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
            The project list could not be loaded. Existing projects were not
            removed. Try again.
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
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <ProjectsIcon className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            No projects yet
          </h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
            Use the Add Project button above to create the first project.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Projects</caption>
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Project
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Subject
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Due date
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
                {projects.map((project) => (
                  <tr key={project.id}>
                    <td className="max-w-xs px-5 py-4">
                      <p className="font-semibold text-slate-900">{project.name}</p>
                      {project.description && (
                        <p
                          className="mt-1 truncate text-xs text-slate-500"
                          title={project.description}
                        >
                          {project.description}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-slate-700">
                      {subjectLabel(subjects, project.subject_id)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={project.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-700">
                      {project.due_date ?? "No due date"}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(project)}
                          disabled={busy}
                          aria-label={`Edit ${project.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(project)}
                          disabled={busy}
                          aria-label={`Delete ${project.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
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

          <ul className="divide-y divide-slate-200 md:hidden">
            {projects.map((project) => (
              <li key={project.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {project.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {subjectLabel(subjects, project.subject_id)}
                    </p>
                  </div>
                  <StatusBadge status={project.status} />
                </div>
                {project.description && (
                  <p className="mt-3 text-sm leading-6 text-slate-600">
                    {project.description}
                  </p>
                )}
                <p className="mt-3 text-xs text-slate-500">
                  Due date: {project.due_date ?? "No due date"}
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(project)}
                    disabled={busy}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
                  >
                    <PencilIcon className="h-4 w-4" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(project)}
                    disabled={busy}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-400"
                  >
                    <TrashIcon className="h-4 w-4" />
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
