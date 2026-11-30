export type ApiIssue = { field?: string; message: string };
type ApiResponse<T> = { success: true; message: string; data: T };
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
  });
  const payload = (await response.json().catch(() => null)) as
    ApiResponse<T> | { message?: string; errors?: ApiIssue[] } | null;
  if (!response.ok) {
    const errorPayload = payload as {
      message?: string;
      errors?: ApiIssue[];
    } | null;
    throw new ApiError(
      response.status,
      errorPayload?.message ?? "Something went wrong. Please try again.",
      errorPayload?.errors ?? [],
    );
  }
  return (payload as ApiResponse<T>).data;
}
