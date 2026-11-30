"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { PlusIcon } from "@/components/icons";
import { PageHeader } from "@/components/PageHeader";
import {
  ProjectsApiError,
  listProjects,
  type Project,
} from "@/lib/projects-api";
import {
  SubjectsApiError,
  listSubjects,
  type Subject,
} from "@/lib/subjects-api";
import {
  TasksApiError,
  listTasks,
  type Task,
} from "@/lib/tasks-api";
import {
  NotesApiError,
  createNote,
  deleteNote,
  listNotes,
  updateNote,
  type Note,
  type NoteFormValues,
} from "@/lib/notes-api";

import { DeleteNoteDialog } from "./DeleteNoteDialog";
import {
  NoteForm,
  type RelationshipError,
  type RelationshipStatus,
} from "./NoteForm";
import { NoteList } from "./NoteList";

type Feedback = {
  kind: "success" | "error";
  message: string;
  details: string[];
};

type FormState = { kind: "create" } | { kind: "edit"; note: Note };

function toErrorFeedback(error: unknown): Feedback {
  if (
    error instanceof NotesApiError ||
    error instanceof SubjectsApiError ||
    error instanceof ProjectsApiError ||
    error instanceof TasksApiError
  ) {
    return { kind: "error", message: error.message, details: error.details };
  }

  return {
    kind: "error",
    message: "Something went wrong. Please try again.",
    details: [],
  };
}

export function NotesManager() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectStatus, setSubjectStatus] =
    useState<RelationshipStatus>("loading");
  const [subjectError, setSubjectError] = useState<RelationshipError>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectStatus, setProjectStatus] =
    useState<RelationshipStatus>("loading");
  const [projectError, setProjectError] = useState<RelationshipError>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskStatus, setTaskStatus] = useState<RelationshipStatus>("loading");
  const [taskError, setTaskError] = useState<RelationshipError>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [formState, setFormState] = useState<FormState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null);

  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const noteLoadControllerRef = useRef<AbortController | null>(null);
  const subjectControllerRef = useRef<AbortController | null>(null);
  const projectControllerRef = useRef<AbortController | null>(null);
  const taskControllerRef = useRef<AbortController | null>(null);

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

  const loadNotes = useCallback(
    async ({ showLoading = false }: { showLoading?: boolean } = {}) => {
      noteLoadControllerRef.current?.abort();
      const controller = new AbortController();
      noteLoadControllerRef.current = controller;

      if (showLoading && mountedRef.current) setLoading(true);

      try {
        const rows = await listNotes(controller.signal);
        if (!controller.signal.aborted && mountedRef.current) {
          setNotes(rows);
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

  const loadAvailableProjects = useCallback(
    async ({ showLoading = false }: { showLoading?: boolean } = {}) => {
      projectControllerRef.current?.abort();
      const controller = new AbortController();
      projectControllerRef.current = controller;

      if (showLoading && mountedRef.current) setProjectStatus("loading");

      try {
        const rows = await listProjects(controller.signal);
        if (!controller.signal.aborted && mountedRef.current) {
          setProjects(rows);
          setProjectStatus("ready");
          setProjectError(null);
        }
        return !controller.signal.aborted && mountedRef.current;
      } catch (error) {
        if (!controller.signal.aborted && mountedRef.current) {
          setProjectStatus("error");
          setProjectError(toErrorFeedback(error));
        }
        return false;
      }
    },
    []
  );

  const loadAvailableTasks = useCallback(
    async ({ showLoading = false }: { showLoading?: boolean } = {}) => {
      taskControllerRef.current?.abort();
      const controller = new AbortController();
      taskControllerRef.current = controller;

      if (showLoading && mountedRef.current) setTaskStatus("loading");

      try {
        const rows = await listTasks(controller.signal);
        if (!controller.signal.aborted && mountedRef.current) {
          setTasks(rows);
          setTaskStatus("ready");
          setTaskError(null);
        }
        return !controller.signal.aborted && mountedRef.current;
      } catch (error) {
        if (!controller.signal.aborted && mountedRef.current) {
          setTaskStatus("error");
          setTaskError(toErrorFeedback(error));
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
      noteLoadControllerRef.current?.abort();
      subjectControllerRef.current?.abort();
      projectControllerRef.current?.abort();
      taskControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    noteLoadControllerRef.current = controller;
    let active = true;

    async function loadInitialNotes() {
      try {
        const rows = await listNotes(controller.signal);
        if (!controller.signal.aborted && active && mountedRef.current) {
          setNotes(rows);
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

    void loadInitialNotes();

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

  useEffect(() => {
    const controller = new AbortController();
    projectControllerRef.current = controller;
    let active = true;

    async function loadInitialProjects() {
      try {
        const rows = await listProjects(controller.signal);
        if (!controller.signal.aborted && active && mountedRef.current) {
          setProjects(rows);
          setProjectStatus("ready");
          setProjectError(null);
        }
      } catch (error) {
        if (!controller.signal.aborted && active && mountedRef.current) {
          setProjectStatus("error");
          setProjectError(toErrorFeedback(error));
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
    taskControllerRef.current = controller;
    let active = true;

    async function loadInitialTasks() {
      try {
        const rows = await listTasks(controller.signal);
        if (!controller.signal.aborted && active && mountedRef.current) {
          setTasks(rows);
          setTaskStatus("ready");
          setTaskError(null);
        }
      } catch (error) {
        if (!controller.signal.aborted && active && mountedRef.current) {
          setTaskStatus("error");
          setTaskError(toErrorFeedback(error));
        }
      }
    }

    void loadInitialTasks();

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

  const openEdit = useCallback((note: Note) => {
    if (busyRef.current) return;
    setFeedback(null);
    setFormState({ kind: "edit", note });
  }, []);

  const closeForm = useCallback(() => {
    if (busyRef.current) return;
    setFormState(null);
  }, []);

  const openDelete = useCallback((note: Note) => {
    if (busyRef.current) return;
    setFeedback(null);
    setDeleteTarget(note);
  }, []);

  const closeDeleteDialog = useCallback(() => {
    if (busyRef.current) return;
    setDeleteTarget(null);
  }, []);

  const handleRefresh = useCallback(async () => {
    if (!beginBusy()) return;
    setFeedback(null);

    try {
      const refreshed = await loadNotes({ showLoading: true });
      if (refreshed) {
        setFeedback({
          kind: "success",
          message: "Notes refreshed.",
          details: [],
        });
      }
    } catch (error) {
      if (mountedRef.current) setFeedback(toErrorFeedback(error));
    } finally {
      endBusy();
    }
  }, [beginBusy, endBusy, loadNotes]);

  const handleRetrySubjects = useCallback(async () => {
    if (!beginBusy()) return;

    try {
      await loadAvailableSubjects({ showLoading: true });
    } finally {
      endBusy();
    }
  }, [beginBusy, endBusy, loadAvailableSubjects]);

  const handleRetryProjects = useCallback(async () => {
    if (!beginBusy()) return;

    try {
      await loadAvailableProjects({ showLoading: true });
    } finally {
      endBusy();
    }
  }, [beginBusy, endBusy, loadAvailableProjects]);

  const handleRetryTasks = useCallback(async () => {
    if (!beginBusy()) return;

    try {
      await loadAvailableTasks({ showLoading: true });
    } finally {
      endBusy();
    }
  }, [beginBusy, endBusy, loadAvailableTasks]);

  const handleFormSubmit = useCallback(
    async (values: NoteFormValues) => {
      if (!formState || !beginBusy()) return;
      setFeedback(null);

      const payload: NoteFormValues = {
        title: values.title.trim(),
        content: values.content,
        subject_id: values.subject_id,
        project_id: values.project_id,
        task_id: values.task_id,
      };

      try {
        if (formState.kind === "create") {
          await createNote(payload);
          const refreshed = await loadNotes();
          setFormState(null);
          applyMutationResult("Note created.", refreshed);
        } else {
          await updateNote(formState.note.id, payload);
          const refreshed = await loadNotes();
          setFormState(null);
          applyMutationResult("Note updated.", refreshed);
        }
      } catch (error) {
        if (mountedRef.current) setFeedback(toErrorFeedback(error));
        throw error;
      } finally {
        endBusy();
      }
    },
    [formState, beginBusy, endBusy, applyMutationResult, loadNotes]
  );

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget || !beginBusy()) return;
    const target = deleteTarget;
    setFeedback(null);

    try {
      await deleteNote(target.id);
      const refreshed = await loadNotes();
      setDeleteTarget(null);
      applyMutationResult("Note deleted.", refreshed);
    } catch (error) {
      if (mountedRef.current) setFeedback(toErrorFeedback(error));
      throw error;
    } finally {
      endBusy();
    }
  }, [deleteTarget, beginBusy, endBusy, applyMutationResult, loadNotes]);

  return (
    <>
      <PageHeader
        eyebrow="Manage"
        title="Notes"
        description="Save quick ideas, reminders, and references as you study."
        action={
          <button
            id="notes-add-button"
            type="button"
            onClick={openCreate}
            disabled={busy || loading}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            <PlusIcon className="h-4 w-4" />
            Create Note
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
                {subjectError.message} Notes cannot be created or edited until
                subject links can be loaded.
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

      {projectStatus === "error" && projectError && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold">Projects unavailable</p>
              <p className="mt-1 text-xs leading-5">
                {projectError.message} Notes cannot be created or edited until
                project links can be loaded.
              </p>
              {projectError.details.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-xs leading-5">
                  {projectError.details.map((detail, index) => (
                    <li key={index}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="button"
              onClick={() => void handleRetryProjects()}
              disabled={busy}
              className="inline-flex items-center rounded-lg border border-current px-3 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Retry projects
            </button>
          </div>
        </div>
      )}

      {taskStatus === "error" && taskError && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold">Tasks unavailable</p>
              <p className="mt-1 text-xs leading-5">
                {taskError.message} Notes cannot be created or edited until task
                links can be loaded.
              </p>
              {taskError.details.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-xs leading-5">
                  {taskError.details.map((detail, index) => (
                    <li key={index}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="button"
              onClick={() => void handleRetryTasks()}
              disabled={busy}
              className="inline-flex items-center rounded-lg border border-current px-3 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Retry tasks
            </button>
          </div>
        </div>
      )}

      {subjectStatus === "ready" && subjects.length === 0 && (
        <div
          role="status"
          className="mb-6 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700"
        >
          No subjects are available. Subject links cannot be selected.
        </div>
      )}
      {projectStatus === "ready" && projects.length === 0 && (
        <div
          role="status"
          className="mb-6 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700"
        >
          No projects are available. Project links cannot be selected.
        </div>
      )}
      {taskStatus === "ready" && tasks.length === 0 && (
        <div
          role="status"
          className="mb-6 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700"
        >
          No tasks are available. Task links cannot be selected.
        </div>
      )}

      {formState && (
        <NoteForm
          key={formState.kind === "edit" ? formState.note.id : "create"}
          mode={formState.kind}
          initialValues={formState.kind === "edit" ? formState.note : undefined}
          subjects={subjects}
          projects={projects}
          tasks={tasks}
          subjectStatus={subjectStatus}
          projectStatus={projectStatus}
          taskStatus={taskStatus}
          subjectError={subjectError}
          projectError={projectError}
          taskError={taskError}
          busy={busy}
          onSubmit={handleFormSubmit}
          onCancel={closeForm}
        />
      )}

      <NoteList
        notes={notes}
        subjects={subjects}
        projects={projects}
        tasks={tasks}
        loaded={hasLoaded}
        loading={loading}
        busy={busy}
        onEdit={openEdit}
        onDelete={openDelete}
        onRefresh={() => void handleRefresh()}
      />

      {deleteTarget && (
        <DeleteNoteDialog
          note={deleteTarget}
          busy={busy}
          onConfirm={handleDeleteConfirm}
          onCancel={closeDeleteDialog}
        />
      )}
    </>
  );
}
