import type {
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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  const body = (await res.json().catch(() => ({}))) as T | ErrorResponse;
  if (!res.ok) {
    throw new Error((body as ErrorResponse).error ?? `request failed (${res.status})`);
  }
  return body as T;
}

export const api = {
  health: () => request<HealthResponse>("/api/health"),
  list: () => request<ListSandboxesResponse>("/api/sandboxes"),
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
