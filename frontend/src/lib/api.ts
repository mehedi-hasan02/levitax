import "server-only";

const API_URL = process.env.API_URL ?? "http://localhost:8000";

export type FieldIssue = { field: string; message: string };

export class ApiError extends Error {
  status: number;
  code: string;
  fields: FieldIssue[];

  constructor(
    status: number,
    code: string,
    message: string,
    fields: FieldIssue[] = [],
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

type ApiOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  token?: string;
  json?: unknown;
  form?: Record<string, string>;
};

type ErrorBody = {
  error?: { code?: string; message?: string; details?: unknown };
};

export async function apiFetch<T>(
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const headers = new Headers({ Accept: "application/json" });
  let body: BodyInit | undefined;

  if (options.token) headers.set("Authorization", `Bearer ${options.token}`);
  if (options.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.json);
  } else if (options.form) {
    body = new URLSearchParams(options.form);
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/v1${path}`, {
      method: options.method ?? "GET",
      headers,
      body,
    });
  } catch {
    throw new ApiError(
      503,
      "API_UNREACHABLE",
      "Can't reach the Levitax server. Please try again in a minute.",
    );
  }

  if (response.status === 204) return undefined as T;

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (data as ErrorBody | null)?.error;
    throw new ApiError(
      response.status,
      error?.code ?? "HTTP_ERROR",
      error?.message ?? `Request failed with status ${response.status}.`,
      Array.isArray(error?.details) ? (error.details as FieldIssue[]) : [],
    );
  }
  return data as T;
}
