// Shared API contract between server/ and web/.
// Import with the `.ts` extension — the server runs Node's native type
// stripping, which requires explicit extensions on relative imports.

export interface SandboxDTO {
  id: string;
  status: string;
  image: string | null;
  createdAt: string;
  region: string;
  environmentId: string;
  destroyAfterIdleMinutes: number | null;
  sleepAfterIdleMinutes: number | null;
  failureReason: string | null;
}

export interface ExecResult {
  exitCode: number | null;
  stdout: string;
  stderr: string;
  truncated: boolean;
  timedOut: boolean;
}

export interface ListSandboxesResponse {
  sandboxes: SandboxDTO[];
}

export interface CreateSandboxRequest {
  image?: string;
  destroyAfterIdleMinutes?: number;
}

export interface ExecRequest {
  command: string;
}

export interface OkResponse {
  ok: boolean;
}

export interface HealthResponse {
  ok: boolean;
  configured: boolean;
}

export interface AccessStatusResponse {
  configured: boolean;
}

export interface ErrorResponse {
  error: string;
}
