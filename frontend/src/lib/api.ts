export type ApiIssue = { field?: string; message: string };
type ApiResponse<T> = { success: true; message: string; data: T };
const messageStatuses = new Set([400, 401, 403, 409, 413, 415, 429]);
const unreachableMessage = "Can't reach the server. Please check that it is running and try again.";
const fallbackMessage = "Something went wrong. Please try again.";

function safeMessage(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 &&
    !/[\r\n<>]|^\s*[{\[]|\b(?:\w*Error|Exception|SQLSTATE|ECONNREFUSED):|:\/\//i.test(value);
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors: ApiIssue[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");
  const response = await fetch(path, {
    ...init,
    headers,
    credentials: "include",
  }).catch((error: unknown) => {
    if (init.signal?.aborted) throw error;
    throw new ApiError(0, unreachableMessage);
  });
  if ([502, 503, 504].includes(response.status)) {
    throw new ApiError(response.status, unreachableMessage);
  }
  if (response.status >= 500) {
    throw new ApiError(response.status, "The server had a problem. Please try again in a moment.");
  }
  const payload = (await response.json().catch(() => null)) as
    ApiResponse<T> | { message?: string; errors?: ApiIssue[] } | null;
  if (!response.ok) {
    const errorPayload = payload as {
      success?: boolean;
      message?: unknown;
      errors?: unknown;
    } | null;
    const errors = Array.isArray(errorPayload?.errors)
      ? errorPayload.errors.filter((issue): issue is ApiIssue =>
        issue && typeof issue.field === "string" && safeMessage(issue.message))
      : [];
    throw new ApiError(
      response.status,
      messageStatuses.has(response.status) && errorPayload?.success === false && safeMessage(errorPayload.message)
        ? errorPayload.message
        : fallbackMessage,
      errors,
    );
  }
  return (payload as ApiResponse<T>).data;
}
