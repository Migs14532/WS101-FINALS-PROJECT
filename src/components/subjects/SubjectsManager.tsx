"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { PlusIcon } from "@/components/icons";
import { PageHeader } from "@/components/PageHeader";
import {
  DEFAULT_SUBJECT_COLOR,
  SubjectsApiError,
  createSubject,
  deleteSubject,
  listSubjects,
  updateSubject,
  type Subject,
  type SubjectFormValues,
} from "@/lib/subjects-api";

import { DeleteSubjectDialog } from "./DeleteSubjectDialog";
import { SubjectForm } from "./SubjectForm";
import { SubjectList } from "./SubjectList";

type Feedback = {
  kind: "success" | "error";
  message: string;
  details: string[];
};

type FormState = { kind: "create" } | { kind: "edit"; subject: Subject };

function toErrorFeedback(error: unknown): Feedback {
  if (error instanceof SubjectsApiError) {
    return { kind: "error", message: error.message, details: error.details };
  }

  return {
    kind: "error",
    message: "Something went wrong. Please try again.",
    details: [],
  };
}

export function SubjectsManager() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [formState, setFormState] = useState<FormState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);

  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const loadControllerRef = useRef<AbortController | null>(null);

  const beginBusy = useCallback(() => {
    if (busyRef.current) return false;
    busyRef.current = true;
    if (mountedRef.current) setBusy(true);
    return true;
  }, []);

  const endBusy = useCallback(() => {
    busyRef.current = false;
    if (mountedRef.current) setBusy(false);
  }, []);

  const loadSubjects = useCallback(
    async ({ showLoading = false }: { showLoading?: boolean } = {}) => {
      loadControllerRef.current?.abort();
      const controller = new AbortController();
      loadControllerRef.current = controller;

      if (showLoading && mountedRef.current) setLoading(true);

      try {
        const rows = await listSubjects(controller.signal);
        if (!controller.signal.aborted && mountedRef.current) {
          setSubjects(rows);
          setHasLoaded(true);
        }
        return !controller.signal.aborted && mountedRef.current;
      } catch (error) {
        if (!controller.signal.aborted && mountedRef.current) {
          setFeedback(toErrorFeedback(error));
        }
        return false;
      } finally {
        if (!controller.signal.aborted && mountedRef.current) {
          setLoading(false);
        }
      }
    },
    []
  );

  const applyMutationResult = useCallback(
    (message: string, refreshed: boolean) => {
      if (!mountedRef.current) return;

      setFeedback(
        refreshed
          ? { kind: "success", message, details: [] }
          : {
              kind: "error",
              message: `${message} However, the list could not be refreshed. Existing rows were kept.`,
              details: [],
            }
      );
    },
    []
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      loadControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadControllerRef.current = controller;
    let active = true;

    async function loadInitialSubjects() {
      try {
        const rows = await listSubjects(controller.signal);
        if (!controller.signal.aborted && active && mountedRef.current) {
          setSubjects(rows);
          setHasLoaded(true);
        }
      } catch (error) {
        if (!controller.signal.aborted && active && mountedRef.current) {
          setFeedback(toErrorFeedback(error));
        }
      } finally {
        if (!controller.signal.aborted && active && mountedRef.current) {
          setLoading(false);
        }
      }
    }

    void loadInitialSubjects();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const openCreate = useCallback(() => {
    if (busyRef.current || loading) return;
    setFeedback(null);
    setFormState({ kind: "create" });
  }, [loading]);

  const openEdit = useCallback((subject: Subject) => {
    if (busyRef.current) return;
    setFeedback(null);
    setFormState({ kind: "edit", subject });
  }, []);

  const closeForm = useCallback(() => {
    if (busyRef.current) return;
    setFormState(null);
  }, []);

  const openDelete = useCallback((subject: Subject) => {
    if (busyRef.current) return;
    setFeedback(null);
    setDeleteTarget(subject);
  }, []);

  const closeDeleteDialog = useCallback(() => {
    if (busyRef.current) return;
    setDeleteTarget(null);
  }, []);

  const handleRefresh = useCallback(async () => {
    if (!beginBusy()) return;
    setFeedback(null);

    try {
      const refreshed = await loadSubjects({ showLoading: true });
      if (refreshed) {
        setFeedback({
          kind: "success",
          message: "Subjects refreshed.",
          details: [],
        });
      }
    } catch (error) {
      if (mountedRef.current) setFeedback(toErrorFeedback(error));
    } finally {
      endBusy();
    }
  }, [beginBusy, endBusy, loadSubjects]);

  const handleFormSubmit = useCallback(
    async (values: SubjectFormValues) => {
      if (!formState || !beginBusy()) return;
      setFeedback(null);

      try {
        if (formState.kind === "create") {
          await createSubject({
            code: values.code,
            name: values.name,
            description: values.description ?? null,
            color: values.color || DEFAULT_SUBJECT_COLOR,
          });
          const refreshed = await loadSubjects();
          setFormState(null);
          applyMutationResult("Subject created.", refreshed);
        } else {
          await updateSubject(formState.subject.id, {
            code: values.code,
            name: values.name,
            description: values.description,
            color: values.color || DEFAULT_SUBJECT_COLOR,
          });
          const refreshed = await loadSubjects();
          setFormState(null);
          applyMutationResult("Subject updated.", refreshed);
        }
      } catch (error) {
        if (mountedRef.current) setFeedback(toErrorFeedback(error));
        throw error;
      } finally {
        endBusy();
      }
    },
    [formState, beginBusy, endBusy, applyMutationResult, loadSubjects]
  );

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget || !beginBusy()) return;
    const target = deleteTarget;
    setFeedback(null);

    try {
      await deleteSubject(target.id);
      const refreshed = await loadSubjects();
      setDeleteTarget(null);
      applyMutationResult("Subject deleted.", refreshed);
    } catch (error) {
      if (mountedRef.current) setFeedback(toErrorFeedback(error));
      throw error;
    } finally {
      endBusy();
    }
  }, [deleteTarget, beginBusy, endBusy, applyMutationResult, loadSubjects]);

  return (
    <>
      <PageHeader
        eyebrow="Manage"
        title="Subjects"
        description="Keep your courses and class topics organized in one place."
        action={
          <button
            id="subjects-add-button"
            type="button"
            onClick={openCreate}
            disabled={busy || loading}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            <PlusIcon className="h-4 w-4" />
            Add Subject
          </button>
        }
      />

      {feedback && (
        <div
          role={feedback.kind === "error" ? "alert" : "status"}
          aria-live={feedback.kind === "error" ? "assertive" : "polite"}
          className={`mb-6 rounded-xl border px-4 py-3 text-sm ${
            feedback.kind === "error"
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold">{feedback.message}</p>
              {feedback.details.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-xs leading-5">
                  {feedback.details.map((detail, index) => (
                    <li key={index}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
            {feedback.kind === "error" && (
              <button
                type="button"
                onClick={() => void handleRefresh()}
                disabled={busy}
                className="inline-flex items-center rounded-lg border border-current px-3 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      )}

      {formState && (
        <SubjectForm
          key={formState.kind === "edit" ? formState.subject.id : "create"}
          mode={formState.kind}
          initialValues={
            formState.kind === "edit"
              ? {
                  code: formState.subject.code,
                  name: formState.subject.name,
                  description: formState.subject.description,
                  color: formState.subject.color,
                }
              : undefined
          }
          busy={busy}
          onSubmit={handleFormSubmit}
          onCancel={closeForm}
        />
      )}

      <SubjectList
        subjects={subjects}
        loaded={hasLoaded}
        loading={loading}
        busy={busy}
        onEdit={openEdit}
        onDelete={openDelete}
        onRefresh={() => void handleRefresh()}
      />

      {deleteTarget && (
        <DeleteSubjectDialog
          subject={deleteTarget}
          busy={busy}
          onConfirm={handleDeleteConfirm}
          onCancel={closeDeleteDialog}
        />
      )}
    </>
  );
}
