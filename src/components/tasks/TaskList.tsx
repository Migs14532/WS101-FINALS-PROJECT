"use client";

import {
  PencilIcon,
  RefreshIcon,
  TasksIcon,
  TrashIcon,
} from "@/components/icons";
import type { Project } from "@/lib/projects-api";
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/tasks-api";

const STATUS_CLASSES: Record<TaskStatus, string> = {
  todo: "bg-slate-100 text-slate-700",
  in_progress: "bg-blue-100 text-blue-700",
  done: "bg-emerald-100 text-emerald-700",
};

const PRIORITY_CLASSES: Record<TaskPriority, string> = {
  low: "bg-slate-100 text-slate-700",
  medium: "bg-amber-100 text-amber-700",
  high: "bg-red-100 text-red-700",
};

function projectLabel(projects: Project[], projectId: string): string {
  const project = projects.find((item) => item.id === projectId);
  if (!project) return "Project unavailable";
  return project.name;
}

function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_CLASSES[status]}`}
    >
      {TASK_STATUS_LABELS[status]}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${PRIORITY_CLASSES[priority]}`}
    >
      {TASK_PRIORITY_LABELS[priority]}
    </span>
  );
}

export function TaskList({
  tasks,
  projects,
  loaded,
  loading,
  busy,
  onEdit,
  onDelete,
  onRefresh,
}: {
  tasks: Task[];
  projects: Project[];
  loaded: boolean;
  loading: boolean;
  busy: boolean;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onRefresh: () => void;
}) {
  const countLabel = tasks.length === 1 ? "1 task" : `${tasks.length} tasks`;

  return (
    <section
      aria-labelledby="task-list-heading"
      aria-busy={loading}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div>
          <h2
            id="task-list-heading"
            className="text-base font-semibold text-slate-900"
          >
            All tasks
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {loading ? "Loading tasks…" : !loaded ? "Tasks unavailable" : countLabel}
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
            Could not load tasks
          </h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
            The task list could not be loaded. Existing tasks were not removed.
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
      ) : tasks.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <TasksIcon className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            No tasks yet
          </h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
            Use the Add Task button above to create the first task.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Tasks</caption>
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Task
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Project
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    Priority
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
                {tasks.map((task) => (
                  <tr key={task.id}>
                    <td className="max-w-xs px-5 py-4">
                      <p className="font-semibold text-slate-900">{task.title}</p>
                      {task.description && (
                        <p
                          className="mt-1 truncate text-xs text-slate-500"
                          title={task.description}
                        >
                          {task.description}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {projectLabel(projects, task.project_id)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={task.status} />
                    </td>
                    <td className="px-5 py-4">
                      <PriorityBadge priority={task.priority} />
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {task.due_date ?? "No due date"}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onEdit(task)}
                          disabled={busy}
                          aria-label={`Edit ${task.title}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(task)}
                          disabled={busy}
                          aria-label={`Delete ${task.title}`}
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
            {tasks.map((task) => (
              <article key={task.id} className="px-5 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900">{task.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {projectLabel(projects, task.project_id)}
                    </p>
                  </div>
                  <StatusBadge status={task.status} />
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <PriorityBadge priority={task.priority} />
                </div>
                {task.description && (
                  <p className="mt-3 text-sm leading-6 text-slate-600">
                    {task.description}
                  </p>
                )}
                <p className="mt-3 text-xs text-slate-500">
                  Due date: {task.due_date ?? "No due date"}
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(task)}
                    disabled={busy}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
                  >
                    <PencilIcon className="h-4 w-4" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(task)}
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
