/**
 * Server-side validation for the TaskFlow API bridge.
 * Keep this module out of client components; it is only imported by the Route Handler.
 */

export const TABLES = ["subjects", "projects", "tasks", "notes"] as const;
export type TaskFlowTable = (typeof TABLES)[number];

export const ACTIONS = ["create", "read", "update", "delete"] as const;
export type TaskFlowAction = (typeof ACTIONS)[number];

export const MAX_REQUEST_BODY_BYTES = 64 * 1024;

export type TaskFlowRequest = {
  table: TaskFlowTable;
  action: TaskFlowAction;
  data: Record<string, unknown>;
  id: string;
};

export type ValidationResult =
  | { ok: true; value: TaskFlowRequest }
  | { ok: false; details: string[] };

const PROJECT_STATUSES = ["planning", "in_progress", "completed", "archived"] as const;
const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
const TASK_PRIORITIES = ["low", "medium", "high"] as const;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

type FieldRule = {
  kind: "text" | "nullableText" | "uuid" | "date" | "enum" | "color";
  requiredOnCreate?: boolean;
  nullable?: boolean;
  maxLength?: number;
  values?: readonly string[];
};

const FIELD_RULES: Record<TaskFlowTable, Record<string, FieldRule>> = {
  subjects: {
    code: { kind: "text", requiredOnCreate: true, maxLength: 50 },
    name: { kind: "text", requiredOnCreate: true, maxLength: 120 },
    description: { kind: "nullableText", nullable: true, maxLength: 1000 },
    color: { kind: "color", maxLength: 7 },
  },
  projects: {
    subject_id: { kind: "uuid", requiredOnCreate: true },
    name: { kind: "text", requiredOnCreate: true, maxLength: 120 },
    description: { kind: "nullableText", nullable: true, maxLength: 1000 },
    status: { kind: "enum", values: PROJECT_STATUSES },
    due_date: { kind: "date", nullable: true },
  },
  tasks: {
    project_id: { kind: "uuid", requiredOnCreate: true },
    title: { kind: "text", requiredOnCreate: true, maxLength: 160 },
    description: { kind: "nullableText", nullable: true, maxLength: 2000 },
    status: { kind: "enum", values: TASK_STATUSES },
    priority: { kind: "enum", values: TASK_PRIORITIES },
    due_date: { kind: "date", nullable: true },
  },
  notes: {
    title: { kind: "text", requiredOnCreate: true, maxLength: 160 },
    content: { kind: "text", requiredOnCreate: true, maxLength: 5000 },
    subject_id: { kind: "uuid", nullable: true },
    project_id: { kind: "uuid", nullable: true },
    task_id: { kind: "uuid", nullable: true },
  },
};

const ALLOWED_TOP_LEVEL_FIELDS = new Set(["table", "action", "data", "id"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isTaskFlowTable(value: unknown): value is TaskFlowTable {
  return typeof value === "string" && TABLES.includes(value as TaskFlowTable);
}

export function isTaskFlowAction(value: unknown): value is TaskFlowAction {
  return typeof value === "string" && ACTIONS.includes(value as TaskFlowAction);
}

function validateDate(value: string): boolean {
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

function validateField(path: string, value: unknown, rule: FieldRule): string | null {
  if (!rule || typeof rule.kind !== "string") {
    return `${path} has an unsupported validation rule.`;
  }

  if (value === null) {
    return rule.nullable ? null : `${path} cannot be null.`;
  }

  switch (rule.kind) {
    case "text": {
      if (typeof value !== "string") return `${path} must be a string.`;
      if (value.trim().length === 0) return `${path} cannot be blank.`;
      if (rule.maxLength !== undefined && value.length > rule.maxLength) {
        return `${path} is too long.`;
      }
      return null;
    }

    case "nullableText": {
      if (typeof value !== "string") return `${path} must be a string or null.`;
      if (rule.maxLength !== undefined && value.length > rule.maxLength) {
        return `${path} is too long.`;
      }
      return null;
    }

    case "uuid": {
      if (typeof value !== "string" || !UUID_PATTERN.test(value)) {
        return `${path} must be a valid UUID.`;
      }
      return null;
    }

    case "date": {
      if (typeof value !== "string" || !validateDate(value)) {
        return `${path} must be a valid date in YYYY-MM-DD format.`;
      }
      return null;
    }

    case "enum": {
      if (typeof value !== "string" || !rule.values?.includes(value)) {
        return `${path} has an unsupported value.`;
      }
      return null;
    }

    case "color": {
      if (typeof value !== "string" || !COLOR_PATTERN.test(value)) {
        return `${path} must use #RRGGBB format.`;
      }
      return null;
    }

    default: {
      return `${path} has an unsupported validation rule.`;
    }
  }
}

function validateData(
  table: TaskFlowTable,
  action: TaskFlowAction,
  data: Record<string, unknown>,
  details: string[]
): void {
  const rules = FIELD_RULES[table];
  const keys = Object.keys(data);

  const unknownFields = keys.filter(
    (key) => !Object.prototype.hasOwnProperty.call(rules, key)
  );
  if (unknownFields.length > 0) {
    details.push(`data contains unsupported field(s): ${unknownFields.join(", ")}.`);
  }

  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(rules, key)) continue;
    const error = validateField(`data.${key}`, data[key], rules[key]);
    if (error) details.push(error);
  }

  if (action === "create") {
    for (const [key, rule] of Object.entries(rules)) {
      if (rule.requiredOnCreate && !Object.prototype.hasOwnProperty.call(data, key)) {
        details.push(`data.${key} is required for create.`);
      }
    }
  }

  if (action === "update" && keys.length === 0) {
    details.push("data must include at least one field to update.");
  }
}

export function validateTaskFlowRequest(input: unknown): ValidationResult {
  const details: string[] = [];

  if (!isRecord(input)) {
    return { ok: false, details: ["Request body must be a JSON object."] };
  }

  for (const key of Object.keys(input)) {
    if (!ALLOWED_TOP_LEVEL_FIELDS.has(key)) {
      details.push(`Request body contains unsupported field: ${key}.`);
    }
  }

  const validTable = isTaskFlowTable(input.table);
  const validAction = isTaskFlowAction(input.action);

  if (!validTable) {
    details.push("table must be one of: subjects, projects, tasks, notes.");
  }

  if (!validAction) {
    details.push("action must be one of: create, read, update, delete.");
  }

  const table: TaskFlowTable = isTaskFlowTable(input.table) ? input.table : TABLES[0];
  const action: TaskFlowAction = isTaskFlowAction(input.action) ? input.action : ACTIONS[0];

  const rawId = input.id;
  let id = "";
  if (typeof rawId === "string") {
    id = rawId;
  } else if (rawId !== undefined) {
    details.push("id must be a string when provided.");
  }

  const needsData = action === "create" || action === "update";
  const data = Object.create(null) as Record<string, unknown>;

  if (input.data !== undefined) {
    if (!isRecord(input.data)) {
      details.push("data must be a JSON object.");
    } else {
      for (const [key, value] of Object.entries(input.data)) {
        data[key] = value;
      }
    }
  } else if (needsData) {
    details.push("data is required for create and update.");
  }

  if (action === "update" || action === "delete") {
    if (!UUID_PATTERN.test(id)) {
      details.push("id must be a valid UUID for update and delete.");
    }
  } else if (id !== "" && rawId !== undefined) {
    details.push("id must be omitted for create and read.");
  }

  if (!needsData && isRecord(input.data) && Object.keys(input.data).length > 0) {
    details.push("data must be empty for read and delete.");
  }

  if (details.length > 0 || !isTaskFlowTable(input.table) || !isTaskFlowAction(input.action)) {
    return { ok: false, details };
  }

  if (needsData) {
    validateData(table, action, data, details);
    if (details.length > 0) return { ok: false, details };
  }

  return {
    ok: true,
    value: {
      table,
      action,
      data: needsData ? data : {},
      id: action === "update" || action === "delete" ? id : "",
    },
  };
}
