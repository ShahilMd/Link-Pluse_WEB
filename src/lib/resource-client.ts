import { isRecord } from "./response-validation";

export class ApiError extends Error {
  readonly status: number;
  readonly retryAfter: string | null;
  constructor(status: number, message: string, retryAfter: string | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export function resourceMessage(payload: unknown, fallback: string): string {
  if (!isRecord(payload)) {
    return fallback;
  }
  if (typeof payload.detail === "string") {
    return payload.detail;
  }
  if (typeof payload.message === "string") {
    return payload.message;
  }
  if (isRecord(payload.error) && typeof payload.error.message === "string") {
    return payload.error.message;
  }
  if (Array.isArray(payload.detail)) {
    const messages = payload.detail.flatMap((error: unknown) =>
      isRecord(error) && typeof error.msg === "string" ? [error.msg] : [],
    );
    return messages.slice(0, 3).join(". ") || fallback;
  }
  return fallback;
}

async function request<T>(
  url: string,
  parse: (value: unknown) => T,
  init: RequestInit,
  authenticated: boolean,
  binary = false,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== null && init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const timeout = AbortSignal.timeout(15000);
  const response = await fetch(url, {
    ...init,
    headers,
    credentials: authenticated ? "same-origin" : "omit",
    cache: "no-store",
    redirect: "error",
    signal: init.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
  });
  if (binary && response.ok) return parse(await response.blob());
  const data: unknown =
    response.status === 204 ? undefined : await response.json().catch(() => null);
  if (!response.ok) {
    if (authenticated && response.status === 401) {
      window.location.replace("/login");
    }
    throw new ApiError(
      response.status,
      resourceMessage(data, "Could not complete the request. Please try again."),
      response.headers.get("retry-after"),
    );
  }
  return parse(data);
}

export function resource<T>(
  path: string,
  parse: (value: unknown) => T,
  init: RequestInit = {},
): Promise<T> {
  return request(`/api/resource${path}`, parse, init, true);
}

export function publicResource<T>(
  path: string,
  parse: (value: unknown) => T,
  signal?: AbortSignal,
): Promise<T> {
  return request(`/api/public${path}`, parse, { signal }, false);
}


export async function downloadResource(path: string, filename: string) {
  const blob = await request(`/api/resource${path}`, (value) => value as Blob, {}, true, true);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
