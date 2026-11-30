export const TASK_TITLE_MAX = 160;
export const TASK_DESCRIPTION_MAX = 2000;

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export const TASK_PRIORITIES = ["low", "medium", "high"] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type TaskFormValues = {
  project_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
};

export type Task = {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
};

export type TaskPayload = {
  project_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
};

type TaskFlowAction = "read" | "create" | "update" | "delete";

type TaskFlowPayload = {
  table: "tasks";
  action: TaskFlowAction;
  data?: Record<string, unknown>;
  id?: string;
};

type TaskFlowResponse<T> = {
  success: boolean;
  table: string | null;
  action: string | null;
  data: T;
  message: string;
  error?: string;
  details?: string[];
};

export class TasksApiError extends Error {
  readonly details: string[];

  constructor(message: string, details: string[] = []) {
    super(message);
    this.name = "TasksApiError";
    this.details = details;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;

  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function isTaskStatus(value: unknown): value is TaskStatus {
  return (
    typeof value === "string" &&
    (TASK_STATUSES as readonly string[]).includes(value)
  );
}

function isTaskPriority(value: unknown): value is TaskPriority {
  return (
    typeof value === "string" &&
    (TASK_PRIORITIES as readonly string[]).includes(value)
  );
}

export function validateTaskForm(
  values: TaskFormValues,
  availableProjectIds?: readonly string[]
): Partial<Record<keyof TaskFormValues, string>> {
  const errors: Partial<Record<keyof TaskFormValues, string>> = {};
  const title = values.title.trim();

  if (values.project_id.trim().length === 0) {
    errors.project_id = "Project is required.";
  } else if (!UUID_PATTERN.test(values.project_id)) {
    errors.project_id = "Select a valid project.";
  } else if (
    availableProjectIds &&
    !availableProjectIds.includes(values.project_id)
  ) {
    errors.project_id = "Select an available project.";
  }

  if (title.length === 0) {
    errors.title = "Task title is required.";
  } else if (title.length > TASK_TITLE_MAX) {
    errors.title = `Task title must be ${TASK_TITLE_MAX} characters or fewer.`;
  }

  if (
    values.description !== null &&
    values.description.length > TASK_DESCRIPTION_MAX
  ) {
    errors.description = `Description must be ${TASK_DESCRIPTION_MAX} characters or fewer.`;
  }

  if (!isTaskStatus(values.status)) {
    errors.status = "Select a valid status.";
  }

  if (!isTaskPriority(values.priority)) {
    errors.priority = "Select a valid priority.";
  }

  if (values.due_date !== null && !isValidDate(values.due_date)) {
    errors.due_date = "Due date must be a valid date in YYYY-MM-DD format.";
  }

  return errors;
}

function collectTaskIssues(value: unknown, path: string): string[] {
  if (!isRecord(value)) {
    return [`${path} must be an object.`];
  }

  const issues: string[] = [];
  const {
    id,
    project_id,
    title,
    description,
    status,
    priority,
    due_date,
  } = value;

  if (typeof id !== "string" || !UUID_PATTERN.test(id)) {
    issues.push(`${path}.id must be a valid UUID.`);
  }

  if (typeof project_id !== "string" || !UUID_PATTERN.test(project_id)) {
    issues.push(`${path}.project_id must be a valid UUID.`);
  }

  if (typeof title !== "string") {
    issues.push(`${path}.title must be a string.`);
  } else if (title.trim().length === 0) {
    issues.push(`${path}.title cannot be blank.`);
  }

  if (description !== null && typeof description !== "string") {
    issues.push(`${path}.description must be a string or null.`);
  }

  if (!isTaskStatus(status)) {
    issues.push(`${path}.status has an unsupported value.`);
  }

  if (!isTaskPriority(priority)) {
    issues.push(`${path}.priority has an unsupported value.`);
  }

  if (due_date !== null && (typeof due_date !== "string" || !isValidDate(due_date))) {
    issues.push(`${path}.due_date must be null or a valid YYYY-MM-DD date.`);
  }

  return issues;
}

export function normalizeTasks(data: unknown): Task[] {
  if (!Array.isArray(data)) {
    throw new TasksApiError(
      "The TaskFlow service returned an unexpected tasks response.",
      ["Expected the tasks read response to contain an array."]
    );
  }

  const issues: string[] = [];
  const tasks: Task[] = [];

  data.forEach((item, index) => {
    const itemIssues = collectTaskIssues(item, `data[${index}]`);
    if (itemIssues.length > 0) {
      issues.push(...itemIssues);
      return;
    }

    const record = item as Record<string, unknown>;
    tasks.push({
      id: record.id as string,
      project_id: record.project_id as string,
      title: record.title as string,
      description: (record.description ?? null) as string | null,
      status: record.status as TaskStatus,
      priority: record.priority as TaskPriority,
      due_date: (record.due_date ?? null) as string | null,
    });
  });

  if (issues.length > 0) {
    throw new TasksApiError(
      "The TaskFlow service returned malformed task data.",
      issues
    );
  }

  return tasks;
}

async function requestTaskFlow<T>(
  payload: TaskFlowPayload,
  signal?: AbortSignal
): Promise<TaskFlowResponse<T>> {
  let response: Response;

  try {
    response = await fetch("/api/taskflow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal,
    });
  } catch {
    if (signal?.aborted) {
      throw new TasksApiError("Request cancelled.");
    }
    throw new TasksApiError(
      "Could not reach the TaskFlow service. Please try again."
    );
  }

  let parsed: unknown;
  try {
    parsed = await response.json();
  } catch {
    throw new TasksApiError(
      "The TaskFlow service returned an unexpected response."
    );
  }

  if (!isRecord(parsed)) {
    throw new TasksApiError(
      "The TaskFlow service returned an unexpected response."
    );
  }

  const details = Array.isArray(parsed.details)
    ? parsed.details.filter(
        (detail): detail is string => typeof detail === "string"
      )
    : [];
  const message =
    typeof parsed.message === "string" && parsed.message.trim().length > 0
      ? parsed.message
      : "TaskFlow request failed.";

  const result: TaskFlowResponse<T> = {
    success: parsed.success === true,
    table: typeof parsed.table === "string" ? parsed.table : null,
    action: typeof parsed.action === "string" ? parsed.action : null,
    data: parsed.data as T,
    message,
    ...(typeof parsed.error === "string" ? { error: parsed.error } : {}),
    ...(details.length > 0 ? { details } : {}),
  };

  if (!response.ok || !result.success) {
    throw new TasksApiError(message, details);
  }

  return result;
}

export async function listTasks(signal?: AbortSignal): Promise<Task[]> {
  const response = await requestTaskFlow<unknown>(
    { table: "tasks", action: "read" },
    signal
  );
  return normalizeTasks(response.data);
}

export async function createTask(input: TaskPayload): Promise<void> {
  await requestTaskFlow({
    table: "tasks",
    action: "create",
    data: {
      project_id: input.project_id,
      title: input.title.trim(),
      description: input.description,
      status: input.status,
      priority: input.priority,
      due_date: input.due_date,
    },
  });
}

export async function updateTask(
  id: string,
  input: TaskPayload
): Promise<void> {
  await requestTaskFlow({
    table: "tasks",
    action: "update",
    id,
    data: {
      project_id: input.project_id,
      title: input.title.trim(),
      description: input.description,
      status: input.status,
      priority: input.priority,
      due_date: input.due_date,
    },
  });
}

export async function deleteTask(id: string): Promise<void> {
  await requestTaskFlow({ table: "tasks", action: "delete", id });
}
