"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

import type { Subject } from "@/lib/subjects-api";
import {
  PROJECT_DESCRIPTION_MAX,
  PROJECT_NAME_MAX,
  PROJECT_STATUS_LABELS,
  PROJECT_STATUSES,
  validateProjectForm,
  type Project,
  type ProjectFormValues,
  type ProjectStatus,
} from "@/lib/projects-api";

export type SubjectLoadStatus = "loading" | "ready" | "error";
export type SubjectLoadError = {
  message: string;
  details: string[];
} | null;

export function ProjectForm({
  mode,
  initialValues,
  subjects,
  subjectStatus,
  subjectError,
  busy,
  onSubmit,
  onCancel,
}: {
  mode: "create" | "edit";
  initialValues?: Project;
  subjects: Subject[];
  subjectStatus: SubjectLoadStatus;
  subjectError: SubjectLoadError;
  busy: boolean;
  onSubmit: (values: ProjectFormValues) => void | Promise<void>;
  onCancel: () => void;
}) {
  const subjectRef = useRef<HTMLSelectElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const statusRef = useRef<HTMLSelectElement>(null);
  const dueDateRef = useRef<HTMLInputElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  const [values, setValues] = useState<ProjectFormValues>({
    subject_id: initialValues?.subject_id ?? "",
    name: initialValues?.name ?? "",
    description: initialValues?.description ?? null,
    status: initialValues?.status ?? "planning",
    due_date: initialValues?.due_date ?? null,
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof ProjectFormValues, string>>
  >({});

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (subjectStatus === "ready") {
      subjectRef.current?.focus();
    } else {
      nameRef.current?.focus();
    }

    return () => {
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus();
      } else {
        document.getElementById("projects-add-button")?.focus();
      }
    };
    // Initial focus is intentionally set once when the form opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    const field = event.target.name as keyof ProjectFormValues;
    const rawValue = event.target.value;
    let value: string | null | ProjectStatus = rawValue;

    if (field === "due_date") {
      value = rawValue === "" ? null : rawValue;
    } else if (field === "status") {
      value = rawValue as ProjectStatus;
    }

    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const payload: ProjectFormValues = {
      subject_id: values.subject_id,
      name: values.name.trim(),
      description: values.description,
      status: values.status,
      due_date: values.due_date,
    };
    const availableSubjectIds = subjects.map((subject) => subject.id);
    const nextErrors = validateProjectForm(payload, availableSubjectIds);
    setErrors(nextErrors);

    if (nextErrors.subject_id) {
      subjectRef.current?.focus();
    } else if (nextErrors.name) {
      nameRef.current?.focus();
    } else if (nextErrors.description) {
      descriptionRef.current?.focus();
    } else if (nextErrors.status) {
      statusRef.current?.focus();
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

  const subjectHintId = "project-subject-hint";
  const subjectErrorId = "project-subject-error";
  const nameHintId = "project-name-hint";
  const nameErrorId = "project-name-error";
  const descriptionHintId = "project-description-hint";
  const descriptionErrorId = "project-description-error";
  const statusHintId = "project-status-hint";
  const statusErrorId = "project-status-error";
  const dueDateHintId = "project-due-date-hint";
  const dueDateErrorId = "project-due-date-error";

  const subjectHint =
    subjectStatus === "loading"
      ? "Loading available subjects…"
      : subjectStatus === "error"
        ? (subjectError?.message ?? "Subjects could not be loaded.")
        : subjects.length === 0
          ? "No subjects are available. Add a subject before creating a project."
          : "Required. Choose the subject this project belongs to.";

  return (
    <section
      aria-labelledby="project-form-heading"
      className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-5">
        <h2
          id="project-form-heading"
          className="text-lg font-semibold text-slate-900"
        >
          {mode === "create" ? "Add project" : "Edit project"}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {mode === "create"
            ? "Choose a subject and provide the project details."
            : "Update the subject, details, status, or due date for this project."}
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
              htmlFor="project-subject"
              className="block text-sm font-semibold text-slate-700"
            >
              Subject
            </label>
            <select
              ref={subjectRef}
              id="project-subject"
              name="subject_id"
              value={values.subject_id}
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
                    : subjects.length === 0
                      ? "No subjects available"
                      : "Select a subject"}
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
              {subjectHint}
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
              htmlFor="project-name"
              className="block text-sm font-semibold text-slate-700"
            >
              Project name
            </label>
            <input
              ref={nameRef}
              id="project-name"
              name="name"
              type="text"
              value={values.name}
              maxLength={PROJECT_NAME_MAX}
              disabled={busy}
              onChange={handleChange}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={
                errors.name ? `${nameErrorId} ${nameHintId}` : nameHintId
              }
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50"
              placeholder="e.g. Todo Console App"
            />
            <p id={nameHintId} className="mt-1 text-xs text-slate-500">
              Required. Maximum {PROJECT_NAME_MAX} characters.
            </p>
            {errors.name && (
              <p id={nameErrorId} className="mt-1 text-xs font-medium text-red-600">
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="project-status"
              className="block text-sm font-semibold text-slate-700"
            >
              Status
            </label>
            <select
              ref={statusRef}
              id="project-status"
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
              {PROJECT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {PROJECT_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
            <p id={statusHintId} className="mt-1 text-xs text-slate-500">
              Defaults to Planning.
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

          <div className="sm:col-span-2">
            <label
              htmlFor="project-description"
              className="block text-sm font-semibold text-slate-700"
            >
              Description
            </label>
            <textarea
              ref={descriptionRef}
              id="project-description"
              name="description"
              rows={3}
              value={values.description ?? ""}
              maxLength={PROJECT_DESCRIPTION_MAX}
              disabled={busy}
              onChange={handleChange}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description
                  ? `${descriptionErrorId} ${descriptionHintId}`
                  : descriptionHintId
              }
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50"
              placeholder="Optional details about this project"
            />
            <p
              id={descriptionHintId}
              className="mt-1 text-xs text-slate-500"
            >
              Optional. Maximum {PROJECT_DESCRIPTION_MAX} characters.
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
              htmlFor="project-due-date"
              className="block text-sm font-semibold text-slate-700"
            >
              Due date
            </label>
            <input
              ref={dueDateRef}
              id="project-due-date"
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
            disabled={busy || subjectStatus !== "ready" || subjects.length === 0}
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            {busy
              ? mode === "create"
                ? "Adding…"
                : "Saving…"
              : mode === "create"
                ? "Add project"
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
