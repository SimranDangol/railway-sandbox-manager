import type {
  AccessStatusResponse,
  CreateSandboxRequest,
  ErrorResponse,
  ExecRequest,
  ExecResult,
  HealthResponse,
  ListSandboxesResponse,
  OkResponse,
  SandboxDTO,
} from "../../shared/types.ts";

export type { ExecResult, SandboxDTO };

let accessToken: string | null = null;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  const res = await fetch(path, {
    ...init,
    headers,
  });
  const body = (await res.json().catch(() => ({}))) as T | ErrorResponse;
  if (!res.ok) {
    if (res.status === 401) accessToken = null;
    throw new ApiError(res.status, (body as ErrorResponse).error ?? `request failed (${res.status})`);
  }
  return body as T;
}

export const api = {
  authStatus: () => request<AccessStatusResponse>("/api/auth/status"),
  health: () => request<HealthResponse>("/api/health"),
  list: () => request<ListSandboxesResponse>("/api/sandboxes"),
  setAccessToken: (token: string) => {
    accessToken = token;
  },
  clearAccessToken: () => {
    accessToken = null;
  },
  create: (body: CreateSandboxRequest = {}) =>
    request<SandboxDTO>("/api/sandboxes", { method: "POST", body: JSON.stringify(body) }),
  run: (id: string, command: string) =>
    request<ExecResult>(`/api/sandboxes/${id}/exec`, {
      method: "POST",
      body: JSON.stringify({ command } satisfies ExecRequest),
    }),
  destroy: (id: string) =>
    request<OkResponse>(`/api/sandboxes/${id}`, { method: "DELETE" }),
};
