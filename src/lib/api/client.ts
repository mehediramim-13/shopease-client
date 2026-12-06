import type { ApiEnvelope, ApiErrorShape, ApiMeta } from "./types";

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;
  errors?: Array<{ path?: string; message?: string }>;
  retryAfter?: number;

  constructor(
    message: string,
    status: number,
    code?: string,
    details?: unknown,
    errors?: Array<{ path?: string; message?: string }>,
    retryAfter?: number,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.errors = errors;
    this.retryAfter = retryAfter;
  }
}

export function isApiErrorShape(value: unknown): value is ApiErrorShape {
  return typeof value === "object" && value !== null;
}

function isApiEnvelope(value: unknown): value is ApiEnvelope<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    "success" in value &&
    typeof (value as Record<string, unknown>).success === "boolean" &&
    "data" in value
  );
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

interface FetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
}

async function rawFetch(path: string, options: FetchOptions = {}) {
  const { query, headers, body, ...rest } = options;

  const url = new URL(`${API_BASE_URL}/api/${path.replace(/^\//, "")}`, "http://localhost");
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
    }
  }

  if (process.env.NODE_ENV === "development") {
    console.info(`[api] ${rest.method ?? "GET"} ${url.toString()}`);
  }

  const res = await fetch(url.toString(), {
    ...rest,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(headers as Record<string, string> | undefined),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const payload: unknown = await res.json().catch(() => null);

  if (!res.ok) {
    const err = (isApiErrorShape(payload) ? payload : {}) as ApiErrorShape;
    const details = err.details as ApiErrorShape | undefined;
    const retryAfter = res.headers.get("Retry-After")
      ? parseInt(res.headers.get("Retry-After")!, 10)
      : err.retryAfter ?? details?.retryAfter;
    throw new ApiError(
      err.message ?? `Request failed with status ${res.status}`,
      res.status,
      err.code,
      err.details,
      err.errors,
      isNaN(retryAfter as number) ? undefined : (retryAfter as number),
    );
  }

  if (isApiEnvelope(payload)) {
    if (!payload.success) {
      throw new ApiError(
        payload.message ?? "Request failed",
        res.status,
        undefined,
        payload,
        payload.errors,
      );
    }
    return { data: payload.data, meta: payload.meta };
  }

  return { data: payload ?? {}, meta: undefined };
}

export async function apiFetch<T>(
  path: string,
  options: FetchOptions = {},
): Promise<T> {
  const result = await rawFetch(path, options);
  return result.data as T;
}

export async function apiFetchWithMeta<T>(
  path: string,
  options: FetchOptions = {},
): Promise<{ data: T; meta?: ApiMeta }> {
  const result = await rawFetch(path, options);
  return { data: result.data as T, meta: result.meta };
}
