export const PROJECT_NAME_MAX = 120;
export const PROJECT_DESCRIPTION_MAX = 1000;

export const PROJECT_STATUSES = [
  "planning",
  "in_progress",
  "completed",
  "archived",
] as const;

export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: "Planning",
  in_progress: "In progress",
  completed: "Completed",
  archived: "Archived",
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type ProjectFormValues = {
  subject_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
};

export type Project = {
  id: string;
  subject_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
};

export type ProjectPayload = {
  subject_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  due_date: string | null;
};

type TaskFlowAction = "read" | "create" | "update" | "delete";

type TaskFlowPayload = {
  table: "projects";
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

export class ProjectsApiError extends Error {
  readonly details: string[];

  constructor(message: string, details: string[] = []) {
    super(message);
    this.name = "ProjectsApiError";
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

function isProjectStatus(value: unknown): value is ProjectStatus {
  return (
    typeof value === "string" &&
    (PROJECT_STATUSES as readonly string[]).includes(value)
  );
}

export function validateProjectForm(
  values: ProjectFormValues,
  availableSubjectIds?: readonly string[]
): Partial<Record<keyof ProjectFormValues, string>> {
  const errors: Partial<Record<keyof ProjectFormValues, string>> = {};
  const name = values.name.trim();

  if (values.subject_id.trim().length === 0) {
    errors.subject_id = "Subject is required.";
  } else if (!UUID_PATTERN.test(values.subject_id)) {
    errors.subject_id = "Select a valid subject.";
  } else if (
    availableSubjectIds &&
    !availableSubjectIds.includes(values.subject_id)
  ) {
    errors.subject_id = "Select an available subject.";
  }

  if (name.length === 0) {
    errors.name = "Project name is required.";
  } else if (name.length > PROJECT_NAME_MAX) {
    errors.name = `Project name must be ${PROJECT_NAME_MAX} characters or fewer.`;
  }

  if (
    values.description !== null &&
    values.description.length > PROJECT_DESCRIPTION_MAX
  ) {
    errors.description = `Description must be ${PROJECT_DESCRIPTION_MAX} characters or fewer.`;
  }

  if (!isProjectStatus(values.status)) {
    errors.status = "Select a valid status.";
  }

  if (values.due_date !== null && !isValidDate(values.due_date)) {
    errors.due_date = "Due date must be a valid date in YYYY-MM-DD format.";
  }

  return errors;
}

function collectProjectIssues(value: unknown, path: string): string[] {
  if (!isRecord(value)) {
    return [`${path} must be an object.`];
  }

  const issues: string[] = [];
  const { id, subject_id, name, description, status, due_date } = value;

  if (typeof id !== "string" || !UUID_PATTERN.test(id)) {
    issues.push(`${path}.id must be a valid UUID.`);
  }

  if (typeof subject_id !== "string" || !UUID_PATTERN.test(subject_id)) {
    issues.push(`${path}.subject_id must be a valid UUID.`);
  }

  if (typeof name !== "string") {
    issues.push(`${path}.name must be a string.`);
  } else if (name.trim().length === 0) {
    issues.push(`${path}.name cannot be blank.`);
  }

  if (description !== null && typeof description !== "string") {
    issues.push(`${path}.description must be a string or null.`);
  }

  if (!isProjectStatus(status)) {
    issues.push(`${path}.status has an unsupported value.`);
  }

  if (due_date !== null && (typeof due_date !== "string" || !isValidDate(due_date))) {
    issues.push(`${path}.due_date must be null or a valid YYYY-MM-DD date.`);
  }

  return issues;
}

export function normalizeProjects(data: unknown): Project[] {
  if (!Array.isArray(data)) {
    throw new ProjectsApiError(
      "The TaskFlow service returned an unexpected projects response.",
      ["Expected the projects read response to contain an array."]
    );
  }

  const issues: string[] = [];
  const projects: Project[] = [];

  data.forEach((item, index) => {
    const itemIssues = collectProjectIssues(item, `data[${index}]`);
    if (itemIssues.length > 0) {
      issues.push(...itemIssues);
      return;
    }

    const record = item as Record<string, unknown>;
    projects.push({
      id: record.id as string,
      subject_id: record.subject_id as string,
      name: record.name as string,
      description: (record.description ?? null) as string | null,
      status: record.status as ProjectStatus,
      due_date: (record.due_date ?? null) as string | null,
    });
  });

  if (issues.length > 0) {
    throw new ProjectsApiError(
      "The TaskFlow service returned malformed project data.",
      issues
    );
  }

  return projects;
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
      throw new ProjectsApiError("Request cancelled.");
    }
    throw new ProjectsApiError(
      "Could not reach the TaskFlow service. Please try again."
    );
  }

  let parsed: unknown;
  try {
    parsed = await response.json();
  } catch {
    throw new ProjectsApiError(
      "The TaskFlow service returned an unexpected response."
    );
  }

  if (!isRecord(parsed)) {
    throw new ProjectsApiError(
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
    throw new ProjectsApiError(message, details);
  }

  return result;
}

export async function listProjects(signal?: AbortSignal): Promise<Project[]> {
  const response = await requestTaskFlow<unknown>(
    { table: "projects", action: "read" },
    signal
  );
  return normalizeProjects(response.data);
}

export async function createProject(input: ProjectPayload): Promise<void> {
  await requestTaskFlow({
    table: "projects",
    action: "create",
    data: {
      subject_id: input.subject_id,
      name: input.name.trim(),
      description: input.description,
      status: input.status,
      due_date: input.due_date,
    },
  });
}

export async function updateProject(
  id: string,
  input: ProjectPayload
): Promise<void> {
  await requestTaskFlow({
    table: "projects",
    action: "update",
    id,
    data: {
      subject_id: input.subject_id,
      name: input.name.trim(),
      description: input.description,
      status: input.status,
      due_date: input.due_date,
    },
  });
}

export async function deleteProject(id: string): Promise<void> {
  await requestTaskFlow({ table: "projects", action: "delete", id });
}
