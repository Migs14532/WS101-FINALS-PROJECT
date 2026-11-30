"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

import type { Project } from "@/lib/projects-api";
import type { Subject } from "@/lib/subjects-api";
import type { Task } from "@/lib/tasks-api";
import {
  NOTE_CONTENT_MAX,
  NOTE_TITLE_MAX,
  validateNoteForm,
  type Note,
  type NoteFormValues,
} from "@/lib/notes-api";

export type RelationshipStatus = "loading" | "ready" | "error";
export type RelationshipError = {
  message: string;
  details: string[];
} | null;

export function NoteForm({
  mode,
  initialValues,
  subjects,
  projects,
  tasks,
  subjectStatus,
  projectStatus,
  taskStatus,
  subjectError,
  projectError,
  taskError,
  busy,
  onSubmit,
  onCancel,
}: {
  mode: "create" | "edit";
  initialValues?: Note;
  subjects: Subject[];
  projects: Project[];
  tasks: Task[];
  subjectStatus: RelationshipStatus;
  projectStatus: RelationshipStatus;
  taskStatus: RelationshipStatus;
  subjectError: RelationshipError;
  projectError: RelationshipError;
  taskError: RelationshipError;
  busy: boolean;
  onSubmit: (values: NoteFormValues) => void | Promise<void>;
  onCancel: () => void;
}) {
  const subjectRef = useRef<HTMLSelectElement>(null);
  const projectRef = useRef<HTMLSelectElement>(null);
  const taskRef = useRef<HTMLSelectElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  const [values, setValues] = useState<NoteFormValues>({
    title: initialValues?.title ?? "",
    content: initialValues?.content ?? "",
    subject_id: initialValues?.subject_id ?? null,
    project_id: initialValues?.project_id ?? null,
    task_id: initialValues?.task_id ?? null,
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof NoteFormValues, string>>
  >({});

  const relationshipsReady =
    subjectStatus === "ready" &&
    projectStatus === "ready" &&
    taskStatus === "ready";

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (subjectStatus === "ready") {
      subjectRef.current?.focus();
    } else {
      titleRef.current?.focus();
    }

    return () => {
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus();
      } else {
        document.getElementById("notes-add-button")?.focus();
      }
    };
    // Initial focus is intentionally set once when the form opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    const field = event.target.name as keyof NoteFormValues;
    const rawValue = event.target.value;
    const value =
      (field === "subject_id" ||
        field === "project_id" ||
        field === "task_id") &&
      rawValue === ""
        ? null
        : rawValue;

    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !relationshipsReady) return;

    const payload: NoteFormValues = {
      title: values.title.trim(),
      content: values.content,
      subject_id: values.subject_id,
      project_id: values.project_id,
      task_id: values.task_id,
    };
    const nextErrors = validateNoteForm(payload, {
      availableSubjectIds: subjects.map((subject) => subject.id),
      availableProjectIds: projects.map((project) => project.id),
      availableTaskIds: tasks.map((task) => task.id),
    });
    setErrors(nextErrors);

    if (nextErrors.subject_id) {
      subjectRef.current?.focus();
    } else if (nextErrors.project_id) {
      projectRef.current?.focus();
    } else if (nextErrors.task_id) {
      taskRef.current?.focus();
    } else if (nextErrors.title) {
      titleRef.current?.focus();
    } else if (nextErrors.content) {
      contentRef.current?.focus();
    }

    if (Object.values(nextErrors).some(Boolean)) return;

    try {
      await onSubmit(payload);
    } catch {
      setTimeout(() => submitRef.current?.focus(), 0);
    }
  }

  const subjectHintId = "note-subject-hint";
  const subjectErrorId = "note-subject-error";
  const projectHintId = "note-project-hint";
  const projectErrorId = "note-project-error";
  const taskHintId = "note-task-hint";
  const taskErrorId = "note-task-error";
  const titleHintId = "note-title-hint";
  const titleErrorId = "note-title-error";
  const contentHintId = "note-content-hint";
  const contentErrorId = "note-content-error";

  function relationshipHint(
    status: RelationshipStatus,
    error: RelationshipError,
    label: string,
    emptyMessage: string
  ): string {
    if (status === "loading") return `Loading available ${label}s…`;
    if (status === "error") return error?.message ?? `${label}s could not be loaded.`;
    if (label === "subject" && subjects.length === 0) return emptyMessage;
    if (label === "project" && projects.length === 0) return emptyMessage;
    if (label === "task" && tasks.length === 0) return emptyMessage;
    return `Optional. Link this note to a ${label}.`;
  }

  return (
    <section
      aria-labelledby="note-form-heading"
      className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-5">
        <h2
          id="note-form-heading"
          className="text-lg font-semibold text-slate-900"
        >
          {mode === "create" ? "Add note" : "Edit note"}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {mode === "create"
            ? "Capture a note and optionally link it to existing records."
            : "Update this note and its optional links."}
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
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="note-subject"
              className="block text-sm font-semibold text-slate-700"
            >
              Subject
            </label>
            <select
              ref={subjectRef}
              id="note-subject"
              name="subject_id"
              value={values.subject_id ?? ""}
              disabled={busy || subjectStatus !== "ready"}
              onChange={handleChange}
              aria-invalid={Boolean(errors.subject_id)}
              aria-describedby={
                errors.subject_id
                  ? `${subjectErrorId} ${subjectHintId}`
                  : subjectHintId
              }
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50"
            >
              <option value="">
                {subjectStatus === "loading"
                  ? "Loading subjects…"
                  : subjectStatus === "error"
                    ? "Subjects unavailable"
                    : "None"}
              </option>
              {subjectStatus === "ready" &&
                subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.code} — {subject.name}
                  </option>
                ))}
            </select>
            <p
              id={subjectHintId}
              className={`mt-1 text-xs ${subjectStatus === "error" ? "font-medium text-red-600" : "text-slate-500"}`}
            >
              {relationshipHint(
                subjectStatus,
                subjectError,
                "subject",
                "No subjects are available."
              )}
            </p>
            {errors.subject_id && (
              <p
                id={subjectErrorId}
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.subject_id}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="note-project"
              className="block text-sm font-semibold text-slate-700"
            >
              Project
            </label>
            <select
              ref={projectRef}
              id="note-project"
              name="project_id"
              value={values.project_id ?? ""}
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
                    : "None"}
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
              {relationshipHint(
                projectStatus,
                projectError,
                "project",
                "No projects are available."
              )}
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

          <div>
            <label
              htmlFor="note-task"
              className="block text-sm font-semibold text-slate-700"
            >
              Task
            </label>
            <select
              ref={taskRef}
              id="note-task"
              name="task_id"
              value={values.task_id ?? ""}
              disabled={busy || taskStatus !== "ready"}
              onChange={handleChange}
              aria-invalid={Boolean(errors.task_id)}
              aria-describedby={
                errors.task_id ? `${taskErrorId} ${taskHintId}` : taskHintId
              }
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50"
            >
              <option value="">
                {taskStatus === "loading"
                  ? "Loading tasks…"
                  : taskStatus === "error"
                    ? "Tasks unavailable"
                    : "None"}
              </option>
              {taskStatus === "ready" &&
                tasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.title}
                  </option>
                ))}
            </select>
            <p
              id={taskHintId}
              className={`mt-1 text-xs ${taskStatus === "error" ? "font-medium text-red-600" : "text-slate-500"}`}
            >
              {relationshipHint(
                taskStatus,
                taskError,
                "task",
                "No tasks are available."
              )}
            </p>
            {errors.task_id && (
              <p
                id={taskErrorId}
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.task_id}
              </p>
            )}
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="note-title"
              className="block text-sm font-semibold text-slate-700"
            >
              Note title
            </label>
            <input
              ref={titleRef}
              id="note-title"
              name="title"
              type="text"
              value={values.title}
              maxLength={NOTE_TITLE_MAX}
              disabled={busy}
              onChange={handleChange}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={
                errors.title ? `${titleErrorId} ${titleHintId}` : titleHintId
              }
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50"
              placeholder="e.g. Lecture reminders"
            />
            <p id={titleHintId} className="mt-1 text-xs text-slate-500">
              Required. Maximum {NOTE_TITLE_MAX} characters.
            </p>
            {errors.title && (
              <p id={titleErrorId} className="mt-1 text-xs font-medium text-red-600">
                {errors.title}
              </p>
            )}
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="note-content"
              className="block text-sm font-semibold text-slate-700"
            >
              Content
            </label>
            <textarea
              ref={contentRef}
              id="note-content"
              name="content"
              rows={5}
              value={values.content}
              maxLength={NOTE_CONTENT_MAX}
              disabled={busy}
              onChange={handleChange}
              aria-invalid={Boolean(errors.content)}
              aria-describedby={
                errors.content
                  ? `${contentErrorId} ${contentHintId}`
                  : contentHintId
              }
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50"
              placeholder="Write your note here"
            />
            <p id={contentHintId} className="mt-1 text-xs text-slate-500">
              Required. Maximum {NOTE_CONTENT_MAX} characters.
            </p>
            {errors.content && (
              <p
                id={contentErrorId}
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.content}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            ref={submitRef}
            type="submit"
            disabled={busy || !relationshipsReady}
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            {busy
              ? mode === "create"
                ? "Adding…"
                : "Saving…"
              : mode === "create"
                ? "Add note"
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
