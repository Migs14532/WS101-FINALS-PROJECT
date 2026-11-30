import { NextResponse } from "next/server";

import {
  MAX_REQUEST_BODY_BYTES,
  isTaskFlowAction,
  isTaskFlowTable,
  validateTaskFlowRequest,
  type TaskFlowAction,
  type TaskFlowTable,
} from "@/lib/taskflow";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UPSTREAM_TIMEOUT_MS = 10_000;

type ApiBody = {
  success: boolean;
  table: string | null;
  action: string | null;
  data: unknown;
  message: string;
  error?: string;
  details?: string[];
};

class BodyTooLargeError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeTable(value: unknown): TaskFlowTable | null {
  return isTaskFlowTable(value) ? value : null;
}

function safeAction(value: unknown): TaskFlowAction | null {
  return isTaskFlowAction(value) ? value : null;
}

function respond(body: ApiBody, status: number): NextResponse {
  return NextResponse.json(body, { status });
}

function fail(
  status: number,
  error: string,
  message: string,
  details?: string[],
  table: TaskFlowTable | null = null,
  action: TaskFlowAction | null = null
): NextResponse {
  return respond(
    {
      success: false,
      table,
      action,
      data: null,
      error,
      message,
      ...(details ? { details } : {}),
    },
    status
  );
}

function methodNotAllowed(): NextResponse {
  return fail(405, "METHOD_NOT_ALLOWED", "Use POST for TaskFlow requests.");
}

async function readBodyWithLimit(request: Request): Promise<string> {
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_REQUEST_BODY_BYTES) {
    throw new BodyTooLargeError();
  }

  if (!request.body) return "";

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let received = 0;
  let text = "";

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;

      received += value.byteLength;
      if (received > MAX_REQUEST_BODY_BYTES) {
        await reader.cancel();
        throw new BodyTooLargeError();
      }

      text += decoder.decode(value, { stream: true });
    }

    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

function getConfig(): { ok: true; url: string; token: string } | { ok: false } {
  const rawUrl = process.env.TASKFLOW_WEBHOOK_URL?.trim();
  const token = process.env.TASKFLOW_WEBHOOK_TOKEN;

  if (!rawUrl || !token) return { ok: false };

  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return { ok: false };
    }
    return { ok: true, url: url.toString(), token };
  } catch {
    return { ok: false };
  }
}

function normalizeUpstreamResponse(
  value: unknown,
  table: TaskFlowTable,
  action: TaskFlowAction
): NextResponse {
  if (!isRecord(value) || typeof value.success !== "boolean") {
    return fail(
      502,
      "UNEXPECTED_UPSTREAM_RESPONSE",
      "The task service returned an unexpected response.",
      undefined,
      table,
      action
    );
  }

  if (!value.success) {
    return respond(
      {
        success: false,
        table,
        action,
        data: null,
        error: "UPSTREAM_REQUEST_FAILED",
        message: "TaskFlow request failed. Check the table, action, and record fields.",
      },
      200
    );
  }

  return respond(
    {
      success: true,
      table,
      action,
      data: value.data ?? null,
      message: "TaskFlow operation completed.",
    },
    200
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    return fail(415, "UNSUPPORTED_MEDIA_TYPE", "Content-Type must be application/json.");
  }

  let rawBody: string;
  try {
    rawBody = await readBodyWithLimit(request);
  } catch (error) {
    if (error instanceof BodyTooLargeError) {
      return fail(413, "REQUEST_TOO_LARGE", "Request body is too large.");
    }
    return fail(400, "INVALID_REQUEST", "Request body could not be read.");
  }

  if (rawBody.trim().length === 0) {
    return fail(400, "INVALID_REQUEST", "Request body must be valid JSON.");
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return fail(400, "INVALID_REQUEST", "Request body must be valid JSON.");
  }

  const context = isRecord(parsedBody) ? parsedBody : {};
  const validation = validateTaskFlowRequest(parsedBody);
  if (!validation.ok) {
    return fail(
      400,
      "VALIDATION_ERROR",
      "Request validation failed.",
      validation.details,
      safeTable(context.table),
      safeAction(context.action)
    );
  }

  const config = getConfig();
  if (!config.ok) {
    return fail(500, "SERVER_CONFIG_ERROR", "TaskFlow server configuration is incomplete.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  let upstream: Response;
  try {
    upstream = await fetch(config.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-TaskFlow-Token": config.token,
      },
      body: JSON.stringify({
        table: validation.value.table,
        action: validation.value.action,
        data: validation.value.data,
        id: validation.value.id,
      }),
      signal: controller.signal,
      cache: "no-store",
    });
  } catch {
    if (controller.signal.aborted) {
      return fail(
        504,
        "UPSTREAM_TIMEOUT",
        "The task service did not respond in time.",
        undefined,
        validation.value.table,
        validation.value.action
      );
    }
    return fail(
      502,
      "UPSTREAM_UNAVAILABLE",
      "The task service is unavailable.",
      undefined,
      validation.value.table,
      validation.value.action
    );
  } finally {
    clearTimeout(timeout);
  }

  if (!upstream.ok) {
    try {
      await upstream.body?.cancel();
    } catch {
      // Ignore cancellation errors; the client receives a generic upstream error.
    }
    return fail(
      502,
      "UPSTREAM_ERROR",
      "The task service returned an error.",
      undefined,
      validation.value.table,
      validation.value.action
    );
  }

  let upstreamBody: unknown;
  try {
    upstreamBody = await upstream.json();
  } catch {
    return fail(
      502,
      "INVALID_UPSTREAM_RESPONSE",
      "The task service returned invalid JSON.",
      undefined,
      validation.value.table,
      validation.value.action
    );
  }

  return normalizeUpstreamResponse(
    upstreamBody,
    validation.value.table,
    validation.value.action
  );
}

export async function GET(): Promise<NextResponse> {
  return methodNotAllowed();
}

export async function PUT(): Promise<NextResponse> {
  return methodNotAllowed();
}

export async function PATCH(): Promise<NextResponse> {
  return methodNotAllowed();
}

export async function DELETE(): Promise<NextResponse> {
  return methodNotAllowed();
}

export async function OPTIONS(): Promise<NextResponse> {
  return methodNotAllowed();
}
