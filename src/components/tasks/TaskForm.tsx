"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

import type { Project } from "@/lib/projects-api";
import {
  TASK_DESCRIPTION_MAX,
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  TASK_TITLE_MAX,
  validateTaskForm,
  type Task,
  type TaskFormValues,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/tasks-api";

export type ProjectLoadStatus = "loading" | "ready" | "error";
export type ProjectLoadError = {
  message: string;
  details: string[];
} | null;

export function TaskForm({
  mode,
  initialValues,
  projects,
  projectStatus,
  projectError,
  busy,
  onSubmit,
  onCancel,
}: {
  mode: "create" | "edit";
  initialValues?: Task;
  projects: Project[];
  projectStatus: ProjectLoadStatus;
  projectError: ProjectLoadError;
  busy: boolean;
  onSubmit: (values: TaskFormValues) => void | Promise<void>;
  onCancel: () => void;
}) {
  const projectRef = useRef<HTMLSelectElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const statusRef = useRef<HTMLSelectElement>(null);
  const priorityRef = useRef<HTMLSelectElement>(null);
  const dueDateRef = useRef<HTMLInputElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  const [values, setValues] = useState<TaskFormValues>({
    project_id: initialValues?.project_id ?? "",
    title: initialValues?.title ?? "",
    description: initialValues?.description ?? null,
    status: initialValues?.status ?? "todo",
    priority: initialValues?.priority ?? "medium",
    due_date: initialValues?.due_date ?? null,
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof TaskFormValues, string>>
  >({});

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (projectStatus === "ready") {
      projectRef.current?.focus();
    } else {
      titleRef.current?.focus();
    }

    return () => {
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus();
      } else {
        document.getElementById("tasks-add-button")?.focus();
      }
    };
    // Initial focus is intentionally set once when the form opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    const field = event.target.name as keyof TaskFormValues;
    const rawValue = event.target.value;
    let value: string | null | TaskStatus | TaskPriority = rawValue;

    if (field === "due_date") {
      value = rawValue === "" ? null : rawValue;
    } else if (field === "status") {
      value = rawValue as TaskStatus;
    } else if (field === "priority") {
      value = rawValue as TaskPriority;
    }

    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const payload: TaskFormValues = {
      project_id: values.project_id,
      title: values.title.trim(),
      description: values.description,
      status: values.status,
      priority: values.priority,
      due_date: values.due_date,
    };
    const availableProjectIds = projects.map((project) => project.id);
    const nextErrors = validateTaskForm(payload, availableProjectIds);
    setErrors(nextErrors);

    if (nextErrors.project_id) {
      projectRef.current?.focus();
    } else if (nextErrors.title) {
      titleRef.current?.focus();
    } else if (nextErrors.description) {
      descriptionRef.current?.focus();
    } else if (nextErrors.status) {
      statusRef.current?.focus();
    } else if (nextErrors.priority) {
      priorityRef.current?.focus();
    } else if (nextErrors.due_date) {
      dueDateRef.current?.focus();
    }

    if (Object.values(nextErrors).some(Boolean)) return;

    try {
      await onSubmit(payload);
    } catch {
      setTimeout(() => submitRef.current?.focus(), 0);
    }
  }

  const projectHintId = "task-project-hint";
  const projectErrorId = "task-project-error";
  const titleHintId = "task-title-hint";
  const titleErrorId = "task-title-error";
  const descriptionHintId = "task-description-hint";
  const descriptionErrorId = "task-description-error";
  const statusHintId = "task-status-hint";
  const statusErrorId = "task-status-error";
  const priorityHintId = "task-priority-hint";
  const priorityErrorId = "task-priority-error";
  const dueDateHintId = "task-due-date-hint";
  const dueDateErrorId = "task-due-date-error";

  const projectHint =
    projectStatus === "loading"
      ? "Loading available projects…"
      : projectStatus === "error"
        ? (projectError?.message ?? "Projects could not be loaded.")
        : projects.length === 0
          ? "No projects are available. Add a project before creating a task."
          : "Required. Choose the project this task belongs to.";

  return (
    <section
      aria-labelledby="task-form-heading"
      className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-5">
        <h2
          id="task-form-heading"
          className="text-lg font-semibold text-slate-900"
        >
          {mode === "create" ? "Add task" : "Edit task"}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {mode === "create"
            ? "Choose a project and provide the task details."
            : "Update the project, details, status, priority, or due date for this task."}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        aria-busy={busy}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !busy) {
            event.preventDefault();
            onCancel();
          }
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="task-project"
              className="block text-sm font-semibold text-slate-700"
            >
              Project
            </label>
            <select
              ref={projectRef}
              id="task-project"
              name="project_id"
              value={values.project_id}
              disabled={busy || projectStatus !== "ready"}
              onChange={handleChange}
              aria-invalid={Boolean(errors.project_id)}
              aria-describedby={
                errors.project_id
                  ? `${projectErrorId} ${projectHintId}`
                  : projectHintId
              }
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50"
            >
              <option value="">
                {projectStatus === "loading"
                  ? "Loading projects…"
                  : projectStatus === "error"
                    ? "Projects unavailable"
                    : projects.length === 0
                      ? "No projects available"
                      : "Select a project"}
              </option>
              {projectStatus === "ready" &&
                projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
            </select>
            <p
              id={projectHintId}
              className={`mt-1 text-xs ${projectStatus === "error" ? "font-medium text-red-600" : "text-slate-500"}`}
            >
              {projectHint}
            </p>
            {errors.project_id && (
              <p
                id={projectErrorId}
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.project_id}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="task-title"
              className="block text-sm font-semibold text-slate-700"
            >
              Task title
            </label>
            <input
              ref={titleRef}
              id="task-title"
              name="title"
              type="text"
              value={values.title}
              maxLength={TASK_TITLE_MAX}
              disabled={busy}
              onChange={handleChange}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={
                errors.title ? `${titleErrorId} ${titleHintId}` : titleHintId
              }
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50"
              placeholder="e.g. Set up development environment"
            />
            <p id={titleHintId} className="mt-1 text-xs text-slate-500">
              Required. Maximum {TASK_TITLE_MAX} characters.
            </p>
            {errors.title && (
              <p id={titleErrorId} className="mt-1 text-xs font-medium text-red-600">
                {errors.title}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-status"
              className="block text-sm font-semibold text-slate-700"
            >
              Status
            </label>
            <select
              ref={statusRef}
              id="task-status"
              name="status"
              value={values.status}
              disabled={busy}
              onChange={handleChange}
              aria-invalid={Boolean(errors.status)}
              aria-describedby={
                errors.status ? `${statusErrorId} ${statusHintId}` : statusHintId
              }
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50"
            >
              {TASK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {TASK_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
            <p id={statusHintId} className="mt-1 text-xs text-slate-500">
              Defaults to To do.
            </p>
            {errors.status && (
              <p
                id={statusErrorId}
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.status}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-priority"
              className="block text-sm font-semibold text-slate-700"
            >
              Priority
            </label>
            <select
              ref={priorityRef}
              id="task-priority"
              name="priority"
              value={values.priority}
              disabled={busy}
              onChange={handleChange}
              aria-invalid={Boolean(errors.priority)}
              aria-describedby={
                errors.priority
                  ? `${priorityErrorId} ${priorityHintId}`
                  : priorityHintId
              }
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50"
            >
              {TASK_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {TASK_PRIORITY_LABELS[priority]}
                </option>
              ))}
            </select>
            <p id={priorityHintId} className="mt-1 text-xs text-slate-500">
              Defaults to Medium.
            </p>
            {errors.priority && (
              <p
                id={priorityErrorId}
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.priority}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="task-description"
              className="block text-sm font-semibold text-slate-700"
            >
              Description
            </label>
            <textarea
              ref={descriptionRef}
              id="task-description"
              name="description"
              rows={3}
              value={values.description ?? ""}
              maxLength={TASK_DESCRIPTION_MAX}
              disabled={busy}
              onChange={handleChange}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description
                  ? `${descriptionErrorId} ${descriptionHintId}`
                  : descriptionHintId
              }
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50"
              placeholder="Optional details about this task"
            />
            <p
              id={descriptionHintId}
              className="mt-1 text-xs text-slate-500"
            >
              Optional. Maximum {TASK_DESCRIPTION_MAX} characters.
            </p>
            {errors.description && (
              <p
                id={descriptionErrorId}
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.description}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-due-date"
              className="block text-sm font-semibold text-slate-700"
            >
              Due date
            </label>
            <input
              ref={dueDateRef}
              id="task-due-date"
              name="due_date"
              type="date"
              value={values.due_date ?? ""}
              disabled={busy}
              onChange={handleChange}
              aria-invalid={Boolean(errors.due_date)}
              aria-describedby={
                errors.due_date
                  ? `${dueDateErrorId} ${dueDateHintId}`
                  : dueDateHintId
              }
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50"
            />
            <p id={dueDateHintId} className="mt-1 text-xs text-slate-500">
              Optional. Use YYYY-MM-DD format.
            </p>
            {errors.due_date && (
              <p
                id={dueDateErrorId}
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.due_date}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            ref={submitRef}
            type="submit"
            disabled={busy || projectStatus !== "ready" || projects.length === 0}
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            {busy
              ? mode === "create"
                ? "Adding…"
                : "Saving…"
              : mode === "create"
                ? "Add task"
                : "Save changes"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            Cancel
          </button>
          <span className="self-center text-xs text-slate-500">
            Press Escape to cancel.
          </span>
        </div>
      </form>
    </section>
  );
}
