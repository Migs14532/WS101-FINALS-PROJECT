export const SUBJECT_CODE_MAX = 50;
export const SUBJECT_NAME_MAX = 120;
export const SUBJECT_DESCRIPTION_MAX = 1000;
export const DEFAULT_SUBJECT_COLOR = "#3b82f6";

const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type SubjectFormValues = {
  code: string;
  name: string;
  description: string | null;
  color: string;
};

export type Subject = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  color: string;
};

export type SubjectPayload = {
  code: string;
  name: string;
  description: string | null;
  color: string;
};

type TaskFlowAction = "read" | "create" | "update" | "delete";

type TaskFlowPayload = {
  table: "subjects";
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

export class SubjectsApiError extends Error {
  readonly details: string[];

  constructor(message: string, details: string[] = []) {
    super(message);
    this.name = "SubjectsApiError";
    this.details = details;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validateSubjectForm(
  values: SubjectFormValues
): Partial<Record<keyof SubjectFormValues, string>> {
  const errors: Partial<Record<keyof SubjectFormValues, string>> = {};
  const code = values.code.trim();
  const name = values.name.trim();

  if (code.length === 0) {
    errors.code = "Subject code is required.";
  } else if (code.length > SUBJECT_CODE_MAX) {
    errors.code = `Subject code must be ${SUBJECT_CODE_MAX} characters or fewer.`;
  }

  if (name.length === 0) {
    errors.name = "Subject name is required.";
  } else if (name.length > SUBJECT_NAME_MAX) {
    errors.name = `Subject name must be ${SUBJECT_NAME_MAX} characters or fewer.`;
  }

  if (
    values.description !== null &&
    values.description.length > SUBJECT_DESCRIPTION_MAX
  ) {
    errors.description = `Description must be ${SUBJECT_DESCRIPTION_MAX} characters or fewer.`;
  }

  if (!COLOR_PATTERN.test(values.color)) {
    errors.color = "Color must use #RRGGBB format.";
  }

  return errors;
}

function collectSubjectIssues(value: unknown, path: string): string[] {
  if (!isRecord(value)) {
    return [`${path} must be an object.`];
  }

  const issues: string[] = [];
  const { id, code, name, description, color } = value;

  if (typeof id !== "string" || !UUID_PATTERN.test(id)) {
    issues.push(`${path}.id must be a valid UUID.`);
  }

  if (typeof code !== "string") {
    issues.push(`${path}.code must be a string.`);
  } else if (code.trim().length === 0) {
    issues.push(`${path}.code cannot be blank.`);
  }

  if (typeof name !== "string") {
    issues.push(`${path}.name must be a string.`);
  } else if (name.trim().length === 0) {
    issues.push(`${path}.name cannot be blank.`);
  }

  if (description !== null && typeof description !== "string") {
    issues.push(`${path}.description must be a string or null.`);
  }

  if (typeof color !== "string" || !COLOR_PATTERN.test(color)) {
    issues.push(`${path}.color must use #RRGGBB format.`);
  }

  return issues;
}

export function normalizeSubjects(data: unknown): Subject[] {
  if (!Array.isArray(data)) {
    throw new SubjectsApiError(
      "The TaskFlow service returned an unexpected subjects response.",
      ["Expected the subjects read response to contain an array."]
    );
  }

  const issues: string[] = [];
  const subjects: Subject[] = [];

  data.forEach((item, index) => {
    const itemIssues = collectSubjectIssues(item, `data[${index}]`);
    if (itemIssues.length > 0) {
      issues.push(...itemIssues);
      return;
    }

    const record = item as Record<string, unknown>;
    subjects.push({
      id: record.id as string,
      code: record.code as string,
      name: record.name as string,
      description: (record.description ?? null) as string | null,
      color: record.color as string,
    });
  });

  if (issues.length > 0) {
    throw new SubjectsApiError(
      "The TaskFlow service returned malformed subject data.",
      issues
    );
  }

  return subjects;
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
      throw new SubjectsApiError("Request cancelled.");
    }
    throw new SubjectsApiError(
      "Could not reach the TaskFlow service. Please try again."
    );
  }

  let parsed: unknown;
  try {
    parsed = await response.json();
  } catch {
    throw new SubjectsApiError(
      "The TaskFlow service returned an unexpected response."
    );
  }

  if (!isRecord(parsed)) {
    throw new SubjectsApiError(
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
    throw new SubjectsApiError(message, details);
  }

  return result;
}

export async function listSubjects(signal?: AbortSignal): Promise<Subject[]> {
  const response = await requestTaskFlow<unknown>(
    { table: "subjects", action: "read" },
    signal
  );
  return normalizeSubjects(response.data);
}

export async function createSubject(input: SubjectPayload): Promise<void> {
  await requestTaskFlow({
    table: "subjects",
    action: "create",
    data: {
      code: input.code.trim(),
      name: input.name.trim(),
      description: input.description,
      color: input.color,
    },
  });
}

export async function updateSubject(
  id: string,
  input: SubjectPayload
): Promise<void> {
  await requestTaskFlow({
    table: "subjects",
    action: "update",
    id,
    data: {
      code: input.code.trim(),
      name: input.name.trim(),
      description: input.description,
      color: input.color,
    },
  });
}

export async function deleteSubject(id: string): Promise<void> {
  await requestTaskFlow({ table: "subjects", action: "delete", id });
}
