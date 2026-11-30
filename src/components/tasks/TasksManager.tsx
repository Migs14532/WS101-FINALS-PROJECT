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
  TasksApiError,
  createTask,
  deleteTask,
  listTasks,
  updateTask,
  type Task,
  type TaskFormValues,
} from "@/lib/tasks-api";

import { DeleteTaskDialog } from "./DeleteTaskDialog";
import {
  TaskForm,
  type ProjectLoadError,
  type ProjectLoadStatus,
} from "./TaskForm";
import { TaskList } from "./TaskList";

type Feedback = {
  kind: "success" | "error";
  message: string;
  details: string[];
};

type FormState = { kind: "create" } | { kind: "edit"; task: Task };

function toErrorFeedback(error: unknown): Feedback {
  if (error instanceof TasksApiError || error instanceof ProjectsApiError) {
    return { kind: "error", message: error.message, details: error.details };
  }

  return {
    kind: "error",
    message: "Something went wrong. Please try again.",
    details: [],
  };
}

function getProjectLabel(projects: Project[], projectId: string): string {
  const project = projects.find((item) => item.id === projectId);
  if (!project) return "Project unavailable";
  return project.name;
}

export function TasksManager() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectStatus, setProjectStatus] =
    useState<ProjectLoadStatus>("loading");
  const [projectError, setProjectError] = useState<ProjectLoadError>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [formState, setFormState] = useState<FormState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const loadControllerRef = useRef<AbortController | null>(null);
  const projectControllerRef = useRef<AbortController | null>(null);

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

  const loadTasks = useCallback(
    async ({ showLoading = false }: { showLoading?: boolean } = {}) => {
      loadControllerRef.current?.abort();
      const controller = new AbortController();
      loadControllerRef.current = controller;

      if (showLoading && mountedRef.current) setLoading(true);

      try {
        const rows = await listTasks(controller.signal);
        if (!controller.signal.aborted && mountedRef.current) {
          setTasks(rows);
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
      projectControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadControllerRef.current = controller;
    let active = true;

    async function loadInitialTasks() {
      try {
        const rows = await listTasks(controller.signal);
        if (!controller.signal.aborted && active && mountedRef.current) {
          setTasks(rows);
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

    void loadInitialTasks();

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

  const openCreate = useCallback(() => {
    if (busyRef.current || loading) return;
    setFeedback(null);
    setFormState({ kind: "create" });
  }, [loading]);

  const openEdit = useCallback((task: Task) => {
    if (busyRef.current) return;
    setFeedback(null);
    setFormState({ kind: "edit", task });
  }, []);

  const closeForm = useCallback(() => {
    if (busyRef.current) return;
    setFormState(null);
  }, []);

  const openDelete = useCallback((task: Task) => {
    if (busyRef.current) return;
    setFeedback(null);
    setDeleteTarget(task);
  }, []);

  const closeDeleteDialog = useCallback(() => {
    if (busyRef.current) return;
    setDeleteTarget(null);
  }, []);

  const handleRefresh = useCallback(async () => {
    if (!beginBusy()) return;
    setFeedback(null);

    try {
      const refreshed = await loadTasks({ showLoading: true });
      if (refreshed) {
        setFeedback({
          kind: "success",
          message: "Tasks refreshed.",
          details: [],
        });
      }
    } catch (error) {
      if (mountedRef.current) setFeedback(toErrorFeedback(error));
    } finally {
      endBusy();
    }
  }, [beginBusy, endBusy, loadTasks]);

  const handleRetryProjects = useCallback(async () => {
    if (!beginBusy()) return;

    try {
      await loadAvailableProjects({ showLoading: true });
    } finally {
      endBusy();
    }
  }, [beginBusy, endBusy, loadAvailableProjects]);

  const handleFormSubmit = useCallback(
    async (values: TaskFormValues) => {
      if (!formState || !beginBusy()) return;
      setFeedback(null);

      const payload: TaskFormValues = {
        project_id: values.project_id,
        title: values.title.trim(),
        description: values.description,
        status: values.status,
        priority: values.priority,
        due_date: values.due_date,
      };

      try {
        if (formState.kind === "create") {
          await createTask(payload);
          const refreshed = await loadTasks();
          setFormState(null);
          applyMutationResult("Task created.", refreshed);
        } else {
          await updateTask(formState.task.id, payload);
          const refreshed = await loadTasks();
          setFormState(null);
          applyMutationResult("Task updated.", refreshed);
        }
      } catch (error) {
        if (mountedRef.current) setFeedback(toErrorFeedback(error));
        throw error;
      } finally {
        endBusy();
      }
    },
    [formState, beginBusy, endBusy, applyMutationResult, loadTasks]
  );

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteTarget || !beginBusy()) return;
    const target = deleteTarget;
    setFeedback(null);

    try {
      await deleteTask(target.id);
      const refreshed = await loadTasks();
      setDeleteTarget(null);
      applyMutationResult("Task deleted.", refreshed);
    } catch (error) {
      if (mountedRef.current) setFeedback(toErrorFeedback(error));
      throw error;
    } finally {
      endBusy();
    }
  }, [deleteTarget, beginBusy, endBusy, applyMutationResult, loadTasks]);

  return (
    <>
      <PageHeader
        eyebrow="Manage"
        title="Tasks"
        description="Track deadlines, priorities, and progress across your work."
        action={
          <button
            id="tasks-add-button"
            type="button"
            onClick={openCreate}
            disabled={busy || loading}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            <PlusIcon className="h-4 w-4" />
            Add Task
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
                {projectError.message} Tasks cannot be created or edited until
                projects can be loaded.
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

      {projectStatus === "ready" && projects.length === 0 && (
        <div
          role="status"
          className="mb-6 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700"
        >
          No projects are available. Add a project before creating a task.
        </div>
      )}

      {formState && (
        <TaskForm
          key={formState.kind === "edit" ? formState.task.id : "create"}
          mode={formState.kind}
          initialValues={formState.kind === "edit" ? formState.task : undefined}
          projects={projects}
          projectStatus={projectStatus}
          projectError={projectError}
          busy={busy}
          onSubmit={handleFormSubmit}
          onCancel={closeForm}
        />
      )}

      <TaskList
        tasks={tasks}
        projects={projects}
        loaded={hasLoaded}
        loading={loading}
        busy={busy}
        onEdit={openEdit}
        onDelete={openDelete}
        onRefresh={() => void handleRefresh()}
      />

      {deleteTarget && (
        <DeleteTaskDialog
          task={deleteTarget}
          projectLabel={getProjectLabel(projects, deleteTarget.project_id)}
          busy={busy}
          onConfirm={handleDeleteConfirm}
          onCancel={closeDeleteDialog}
        />
      )}
    </>
  );
}
