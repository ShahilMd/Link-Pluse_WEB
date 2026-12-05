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
  if (!payload || typeof payload !== "object") return fallback;
  const data = payload as Record<string, unknown>;
  if (typeof data.detail === "string") return data.detail;
  if (typeof data.message === "string") return data.message;
  if (data.error && typeof data.error === "object" && typeof (data.error as Record<string, unknown>).message === "string") return (data.error as { message: string }).message;
  if (Array.isArray(data.detail)) {
    const messages = data.detail.flatMap((error: unknown) => {
      if (!error || typeof error !== "object") return [];
      const item = error as Record<string, unknown>;
      return typeof item.msg === "string" ? [item.msg] : [];
    });
    return messages.slice(0, 3).join(". ") || fallback;
  }
  return fallback;
}

async function request<T>(url: string, parse: (value: unknown) => T, init: RequestInit, authenticated: boolean): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body != null) headers.set("Content-Type", "application/json");
  const timeout = AbortSignal.timeout(15000);
  const response = await fetch(url, {
    ...init, headers, credentials: authenticated ? "same-origin" : "omit", cache: "no-store", redirect: "error",
    signal: init.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
  });
  const data = response.status === 204 ? undefined : await response.json().catch(() => null);
  if (!response.ok) {
    if (authenticated && response.status === 401) window.location.replace("/login");
    throw new ApiError(response.status, resourceMessage(data, "Could not complete the request. Please try again."), response.headers.get("retry-after"));
  }
  return parse(data);
}

export function resource<T>(path: string, parse: (value: unknown) => T, init: RequestInit = {}): Promise<T> {
  return request(`/api/resource${path}`, parse, init, true);
}

export function publicResource<T>(path: string, parse: (value: unknown) => T, signal?: AbortSignal): Promise<T> {
  return request(`/api/public${path}`, parse, { signal }, false);
}
