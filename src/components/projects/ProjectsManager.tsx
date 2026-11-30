"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { PlusIcon } from "@/components/icons";
import { PageHeader } from "@/components/PageHeader";
import {
  ProjectsApiError,
  createProject,
  deleteProject,
  listProjects,
  updateProject,
  type Project,
  type ProjectFormValues,
} from "@/lib/projects-api";
import {
  SubjectsApiError,
  listSubjects,
  type Subject,
} from "@/lib/subjects-api";

import { DeleteProjectDialog } from "./DeleteProjectDialog";
import {
  ProjectForm,
  type SubjectLoadError,
  type SubjectLoadStatus,
} from "./ProjectForm";
import { ProjectList } from "./ProjectList";

type Feedback = {
  kind: "success" | "error";
  message: string;
  details: string[];
};

type FormState = { kind: "create" } | { kind: "edit"; project: Project };

function toErrorFeedback(error: unknown): Feedback {
  if (error instanceof ProjectsApiError || error instanceof SubjectsApiError) {
    return { kind: "error", message: error.message, details: error.details };
  }

  return {
    kind: "error",
    message: "Something went wrong. Please try again.",
    details: [],
  };
}

function getSubjectLabel(subjects: Subject[], subjectId: string): string {
  const subject = subjects.find((item) => item.id === subjectId);
  if (!subject) return "Subject unavailable";
  return `${subject.code} — ${subject.name}`;
}

export function ProjectsManager() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectStatus, setSubjectStatus] =
    useState<SubjectLoadStatus>("loading");
  const [subjectError, setSubjectError] = useState<SubjectLoadError>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [formState, setFormState] = useState<FormState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const loadControllerRef = useRef<AbortController | null>(null);
  const subjectControllerRef = useRef<AbortController | null>(null);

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

  const loadProjects = useCallback(
    async ({ showLoading = false }: { showLoading?: boolean } = {}) => {
      loadControllerRef.current?.abort();
      const controller = new AbortController();
      loadControllerRef.current = controller;

      if (showLoading && mountedRef.current) setLoading(true);

      try {
        const rows = await listProjects(controller.signal);
        if (!controller.signal.aborted && mountedRef.current) {
          setProjects(rows);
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

  const loadAvailableSubjects = useCallback(
    async ({ showLoading = false }: { showLoading?: boolean } = {}) => {
      subjectControllerRef.current?.abort();
      const controller = new AbortController();
      subjectControllerRef.current = controller;

      if (showLoading && mountedRef.current) setSubjectStatus("loading");

      try {
        const rows = await listSubjects(controller.signal);
        if (!controller.signal.aborted && mountedRef.current) {
          setSubjects(rows);
          setSubjectStatus("ready");
          setSubjectError(null);
        }
        return !controller.signal.aborted && mountedRef.current;
      } catch (error) {
        if (!controller.signal.aborted && mountedRef.current) {
          setSubjectStatus("error");
          setSubjectError(toErrorFeedback(error));
        }
        return false;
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
      subjectControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadControllerRef.current = controller;
    let active = true;

    async function loadInitialProjects() {
      try {
        const rows = await listProjects(controller.signal);
        if (!controller.signal.aborted && active && mountedRef.current) {
          setProjects(rows);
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

    void loadInitialProjects();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    subjectControllerRef.current = controller;
    let active = true;

    async function loadInitialSubjects() {
      try {
        const rows = await listSubjects(controller.signal);
        if (!controller.signal.aborted && active && mountedRef.current) {
          setSubjects(rows);
          setSubjectStatus("ready");
          setSubjectError(null);
        }
      } catch (error) {
        if (!controller.signal.aborted && active && mountedRef.current) {
          setSubjectStatus("error");
          setSubjectError(toErrorFeedback(error));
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

  const openEdit = useCallback((project: Project) => {
    if (busyRef.current) return;
    setFeedback(null);
    setFormState({ kind: "edit", project });
  }, []);

  const closeForm = useCallback(() => {
    if (busyRef.current) return;
    setFormState(null);
  }, []);

  const openDelete = useCallback((project: Project) => {
    if (busyRef.current) return;
    setFeedback(null);
    setDeleteTarget(project);
  }, []);

  const closeDeleteDialog = useCallback(() => {
    if (busyRef.current) return;
    setDeleteTarget(null);
  }, []);

  const handleRefresh = useCallback(async () => {
    if (!beginBusy()) return;
    setFeedback(null);

    try {
      const refreshed = await loadProjects({ showLoading: true });
      if (refreshed) {
        setFeedback({
          kind: "success",
          message: "Projects refreshed.",
          details: [],
        });
      }
    } catch (error) {
      if (mountedRef.current) setFeedback(toErrorFeedback(error));
    } finally {
      endBusy();
    }
  }, [beginBusy, endBusy, loadProjects]);

  const handleRetrySubjects = useCallback(async () => {
    if (!beginBusy()) return;

    try {
      await loadAvailableSubjects({ showLoading: true });
    } finally {
      endBusy();
    }
  }, [beginBusy, endBusy, loadAvailableSubjects]);

  const handleFormSubmit = useCallback(
    async (values: ProjectFormValues) => {
      if (!formState || !beginBusy()) return;
      setFeedback(null);

      const payload: ProjectFormValues = {
        subject_id: values.subject_id,
        name: values.name.trim(),
        description: values.description,
        status: values.status,
        due_date: values.due_date,
      };

      try {
        if (formState.kind === "create") {
          await createProject(payload);
          const refreshed = await loadProjects();
          setFormState(null);
          applyMutationResult("Project created.", refreshed);
        } else {
          await updateProject(formState.project.id, payload);
          const refreshed = await loadProjects();
          setFormState(null);
          applyMutationResult("Project updated.", refreshed);
        }
      } catch (error) {
        if (mountedRef.current) setFeedback(toErrorFeedback(error));
        throw error;
      } finally {
        endBusy();
      }
    },
    [formState, beginBusy, endBusy, applyMutationResult, loadProjects]
  );

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget || !beginBusy()) return;
    const target = deleteTarget;
    setFeedback(null);

    try {
      await deleteProject(target.id);
      const refreshed = await loadProjects();
      setDeleteTarget(null);
      applyMutationResult("Project deleted.", refreshed);
    } catch (error) {
      if (mountedRef.current) setFeedback(toErrorFeedback(error));
      throw error;
    } finally {
      endBusy();
    }
  }, [deleteTarget, beginBusy, endBusy, applyMutationResult, loadProjects]);

  return (
    <>
      <PageHeader
        eyebrow="Manage"
        title="Projects"
        description="Group assignments and related work into focused projects."
        action={
          <button
            id="projects-add-button"
            type="button"
            onClick={openCreate}
            disabled={busy || loading}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            <PlusIcon className="h-4 w-4" />
            Add Project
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

      {subjectStatus === "error" && subjectError && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold">Subjects unavailable</p>
              <p className="mt-1 text-xs leading-5">
                {subjectError.message} Projects cannot be created or edited
                until subjects can be loaded.
              </p>
              {subjectError.details.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-xs leading-5">
                  {subjectError.details.map((detail, index) => (
                    <li key={index}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="button"
              onClick={() => void handleRetrySubjects()}
              disabled={busy}
              className="inline-flex items-center rounded-lg border border-current px-3 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Retry subjects
            </button>
          </div>
        </div>
      )}

      {subjectStatus === "ready" && subjects.length === 0 && (
        <div
          role="status"
          className="mb-6 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700"
        >
          No subjects are available. Add a subject before creating a project.
        </div>
      )}

      {formState && (
        <ProjectForm
          key={formState.kind === "edit" ? formState.project.id : "create"}
          mode={formState.kind}
          initialValues={formState.kind === "edit" ? formState.project : undefined}
          subjects={subjects}
          subjectStatus={subjectStatus}
          subjectError={subjectError}
          busy={busy}
          onSubmit={handleFormSubmit}
          onCancel={closeForm}
        />
      )}

      <ProjectList
        projects={projects}
        subjects={subjects}
        loaded={hasLoaded}
        loading={loading}
        busy={busy}
        onEdit={openEdit}
        onDelete={openDelete}
        onRefresh={() => void handleRefresh()}
      />

      {deleteTarget && (
        <DeleteProjectDialog
          project={deleteTarget}
          subjectLabel={getSubjectLabel(subjects, deleteTarget.subject_id)}
          busy={busy}
          onConfirm={handleDeleteConfirm}
          onCancel={closeDeleteDialog}
        />
      )}
    </>
  );
}
