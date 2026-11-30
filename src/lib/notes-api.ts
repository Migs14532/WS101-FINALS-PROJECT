export const NOTE_TITLE_MAX = 160;
export const NOTE_CONTENT_MAX = 5000;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type NoteFormValues = {
  title: string;
  content: string;
  subject_id: string | null;
  project_id: string | null;
  task_id: string | null;
};

export type Note = {
  id: string;
  title: string;
  content: string;
  subject_id: string | null;
  project_id: string | null;
  task_id: string | null;
};

export type NotePayload = {
  title: string;
  content: string;
  subject_id: string | null;
  project_id: string | null;
  task_id: string | null;
};

type TaskFlowAction = "read" | "create" | "update" | "delete";

type TaskFlowPayload = {
  table: "notes";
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

export class NotesApiError extends Error {
  readonly details: string[];

  constructor(message: string, details: string[] = []) {
    super(message);
    this.name = "NotesApiError";
    this.details = details;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

type RelationshipOptions = {
  availableSubjectIds?: readonly string[];
  availableProjectIds?: readonly string[];
  availableTaskIds?: readonly string[];
};

function validateRelationship(
  value: string | null,
  label: string,
  availableIds: readonly string[] | undefined,
  errors: Partial<Record<keyof NoteFormValues, string>>,
  field: keyof NoteFormValues
) {
  if (value === null) return;

  if (!UUID_PATTERN.test(value)) {
    errors[field] = `Select a valid ${label}.`;
  } else if (availableIds && !availableIds.includes(value)) {
    errors[field] = `Select an available ${label}.`;
  }
}

export function validateNoteForm(
  values: NoteFormValues,
  options: RelationshipOptions = {}
): Partial<Record<keyof NoteFormValues, string>> {
  const errors: Partial<Record<keyof NoteFormValues, string>> = {};
  const title = values.title.trim();
  const content = values.content.trim();

  if (title.length === 0) {
    errors.title = "Note title is required.";
  } else if (title.length > NOTE_TITLE_MAX) {
    errors.title = `Note title must be ${NOTE_TITLE_MAX} characters or fewer.`;
  }

  if (content.length === 0) {
    errors.content = "Note content is required.";
  } else if (content.length > NOTE_CONTENT_MAX) {
    errors.content = `Note content must be ${NOTE_CONTENT_MAX} characters or fewer.`;
  }

  validateRelationship(
    values.subject_id,
    "subject",
    options.availableSubjectIds,
    errors,
    "subject_id"
  );
  validateRelationship(
    values.project_id,
    "project",
    options.availableProjectIds,
    errors,
    "project_id"
  );
  validateRelationship(
    values.task_id,
    "task",
    options.availableTaskIds,
    errors,
    "task_id"
  );

  return errors;
}

function collectNoteIssues(value: unknown, path: string): string[] {
  if (!isRecord(value)) {
    return [`${path} must be an object.`];
  }

  const issues: string[] = [];
  const { id, title, content } = value;

  if (typeof id !== "string" || !UUID_PATTERN.test(id)) {
    issues.push(`${path}.id must be a valid UUID.`);
  }

  if (typeof title !== "string") {
    issues.push(`${path}.title must be a string.`);
  } else if (title.trim().length === 0) {
    issues.push(`${path}.title cannot be blank.`);
  }

  if (typeof content !== "string") {
    issues.push(`${path}.content must be a string.`);
  } else if (content.trim().length === 0) {
    issues.push(`${path}.content cannot be blank.`);
  }

  for (const field of ["subject_id", "project_id", "task_id"] as const) {
    const relation = value[field];
    if (
      relation !== null &&
      (typeof relation !== "string" || !UUID_PATTERN.test(relation))
    ) {
      issues.push(`${path}.${field} must be null or a valid UUID.`);
    }
  }

  return issues;
}

export function normalizeNotes(data: unknown): Note[] {
  if (!Array.isArray(data)) {
    throw new NotesApiError(
      "The TaskFlow service returned an unexpected notes response.",
      ["Expected the notes read response to contain an array."]
    );
  }

  const issues: string[] = [];
  const notes: Note[] = [];

  data.forEach((item, index) => {
    const itemIssues = collectNoteIssues(item, `data[${index}]`);
    if (itemIssues.length > 0) {
      issues.push(...itemIssues);
      return;
    }

    const record = item as Record<string, unknown>;
    notes.push({
      id: record.id as string,
      title: record.title as string,
      content: record.content as string,
      subject_id: (record.subject_id ?? null) as string | null,
      project_id: (record.project_id ?? null) as string | null,
      task_id: (record.task_id ?? null) as string | null,
    });
  });

  if (issues.length > 0) {
    throw new NotesApiError(
      "The TaskFlow service returned malformed note data.",
      issues
    );
  }

  return notes;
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
      throw new NotesApiError("Request cancelled.");
    }
    throw new NotesApiError(
      "Could not reach the TaskFlow service. Please try again."
    );
  }

  let parsed: unknown;
  try {
    parsed = await response.json();
  } catch {
    throw new NotesApiError(
      "The TaskFlow service returned an unexpected response."
    );
  }

  if (!isRecord(parsed)) {
    throw new NotesApiError(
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
    throw new NotesApiError(message, details);
  }

  return result;
}

export async function listNotes(signal?: AbortSignal): Promise<Note[]> {
  const response = await requestTaskFlow<unknown>(
    { table: "notes", action: "read" },
    signal
  );
  return normalizeNotes(response.data);
}

export async function createNote(input: NotePayload): Promise<void> {
  await requestTaskFlow({
    table: "notes",
    action: "create",
    data: {
      title: input.title.trim(),
      content: input.content,
      subject_id: input.subject_id,
      project_id: input.project_id,
      task_id: input.task_id,
    },
  });
}

export async function updateNote(
  id: string,
  input: NotePayload
): Promise<void> {
  await requestTaskFlow({
    table: "notes",
    action: "update",
    id,
    data: {
      title: input.title.trim(),
      content: input.content,
      subject_id: input.subject_id,
      project_id: input.project_id,
      task_id: input.task_id,
    },
  });
}

export async function deleteNote(id: string): Promise<void> {
  await requestTaskFlow({ table: "notes", action: "delete", id });
}
