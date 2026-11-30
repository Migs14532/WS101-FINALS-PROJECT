"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

import {
  DEFAULT_SUBJECT_COLOR,
  SUBJECT_CODE_MAX,
  SUBJECT_DESCRIPTION_MAX,
  SUBJECT_NAME_MAX,
  validateSubjectForm,
  type SubjectFormValues,
} from "@/lib/subjects-api";

export function SubjectForm({
  mode,
  initialValues,
  busy,
  onSubmit,
  onCancel,
}: {
  mode: "create" | "edit";
  initialValues?: SubjectFormValues;
  busy: boolean;
  onSubmit: (values: SubjectFormValues) => void | Promise<void>;
  onCancel: () => void;
}) {
  const codeRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  const [values, setValues] = useState<SubjectFormValues>({
    code: initialValues?.code ?? "",
    name: initialValues?.name ?? "",
    description: initialValues?.description ?? null,
    color: initialValues?.color ?? DEFAULT_SUBJECT_COLOR,
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof SubjectFormValues, string>>
  >({});

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    codeRef.current?.focus();

    return () => {
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus();
      } else {
        document.getElementById("subjects-add-button")?.focus();
      }
    };
  }, []);

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const field = event.target.name as keyof SubjectFormValues;
    const value = event.target.value;

    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const payload: SubjectFormValues = {
      code: values.code.trim(),
      name: values.name.trim(),
      description: values.description,
      color: values.color,
    };
    const nextErrors = validateSubjectForm(payload);
    setErrors(nextErrors);

    if (nextErrors.code) {
      codeRef.current?.focus();
    } else if (nextErrors.name) {
      nameRef.current?.focus();
    } else if (nextErrors.description) {
      descriptionRef.current?.focus();
    } else if (nextErrors.color) {
      submitRef.current?.focus();
    }

    if (Object.values(nextErrors).some(Boolean)) return;

    try {
      await onSubmit(payload);
    } catch {
      setTimeout(() => submitRef.current?.focus(), 0);
    }
  }

  return (
    <section
      aria-labelledby="subject-form-heading"
      className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-5">
        <h2
          id="subject-form-heading"
          className="text-lg font-semibold text-slate-900"
        >
          {mode === "create" ? "Add subject" : "Edit subject"}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {mode === "create"
            ? "Enter a short code and the full subject name."
            : "Update the code, name, or description for this subject."}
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
          <div>
            <label
              htmlFor="subject-code"
              className="block text-sm font-semibold text-slate-700"
            >
              Subject code
            </label>
            <input
              ref={codeRef}
              id="subject-code"
              name="code"
              type="text"
              value={values.code}
              maxLength={SUBJECT_CODE_MAX}
              disabled={busy}
              onChange={handleChange}
              aria-invalid={Boolean(errors.code)}
              aria-describedby={
                errors.code ? "subject-code-error subject-code-hint" : "subject-code-hint"
              }
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50"
              placeholder="e.g. CS101"
            />
            <p id="subject-code-hint" className="mt-1 text-xs text-slate-500">
              Required. Maximum {SUBJECT_CODE_MAX} characters.
            </p>
            {errors.code && (
              <p
                id="subject-code-error"
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.code}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="subject-name"
              className="block text-sm font-semibold text-slate-700"
            >
              Subject name
            </label>
            <input
              ref={nameRef}
              id="subject-name"
              name="name"
              type="text"
              value={values.name}
              maxLength={SUBJECT_NAME_MAX}
              disabled={busy}
              onChange={handleChange}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={
                errors.name ? "subject-name-error subject-name-hint" : "subject-name-hint"
              }
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50"
              placeholder="e.g. Introduction to Programming"
            />
            <p id="subject-name-hint" className="mt-1 text-xs text-slate-500">
              Required. Maximum {SUBJECT_NAME_MAX} characters.
            </p>
            {errors.name && (
              <p
                id="subject-name-error"
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.name}
              </p>
            )}
          </div>

          {mode === "edit" && (
            <div className="sm:col-span-2">
              <label
                htmlFor="subject-description"
                className="block text-sm font-semibold text-slate-700"
              >
                Description
              </label>
              <textarea
                ref={descriptionRef}
                id="subject-description"
                name="description"
                rows={3}
                value={values.description ?? ""}
                maxLength={SUBJECT_DESCRIPTION_MAX}
                disabled={busy}
                onChange={handleChange}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description
                    ? "subject-description-error subject-description-hint"
                    : "subject-description-hint"
                }
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50"
                placeholder="Optional details about this subject"
              />
              <p
                id="subject-description-hint"
                className="mt-1 text-xs text-slate-500"
              >
                Optional. Maximum {SUBJECT_DESCRIPTION_MAX} characters.
              </p>
              {errors.description && (
                <p
                  id="subject-description-error"
                  className="mt-1 text-xs font-medium text-red-600"
                >
                  {errors.description}
                </p>
              )}
            </div>
          )}
        </div>

        {errors.color && (
          <p className="mt-4 text-sm font-medium text-red-600" role="alert">
            {errors.color}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            ref={submitRef}
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            {busy
              ? mode === "create"
                ? "Adding…"
                : "Saving…"
              : mode === "create"
                ? "Add subject"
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
