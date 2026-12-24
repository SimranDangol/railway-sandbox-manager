import { Sandbox } from "railway";
import { config } from "../config.ts";
import type { CreateSandboxRequest, ExecResult, SandboxDTO } from "../../shared/types.ts";

export type { CreateSandboxRequest, ExecResult, SandboxDTO };

// Thin wrapper over the Railway SDK so routes never touch it directly.
// The SDK reads RAILWAY_TOKEN / RAILWAY_API_TOKEN / RAILWAY_ENVIRONMENT_ID
// from the environment itself; nothing here handles the credential.
export const railway = {
  // Cheapest possible upstream call — used by /api/health to prove the
  // configured credential actually works, not just that it's present.
  async ping(timeoutMs = 4000): Promise<{ ok: boolean; error?: string }> {
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        Sandbox.list({ first: 1 }),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("upstream timeout")), timeoutMs);
        }),
      ]);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    } finally {
      clearTimeout(timer);
    }
  },

  listSandboxes() {
    return Sandbox.list({ first: config.listLimit });
  },

  async createSandbox(input: CreateSandboxRequest) {
    return Sandbox.create({
      ...(input.image ? { image: input.image } : {}),
      ...(input.destroyAfterIdleMinutes !== undefined
        ? { destroyAfterIdleMinutes: input.destroyAfterIdleMinutes }
        : {}),
    });
  },

  async getSandbox(id: string) {
    return Sandbox.connect(id);
  },

  async runCommand(id: string, command: string): Promise<ExecResult> {
    const sandbox = await Sandbox.connect(id);
    const result = await sandbox.execHttp(command, { timeoutSec: config.execTimeoutSec });
    return {
      exitCode: result.exitCode,
      stdout: result.stdout,
      stderr: result.stderr,
      truncated: result.truncated,
      timedOut: result.timedOut,
    };
  },

  async destroySandbox(id: string) {
    const sandbox = await Sandbox.connect(id);
    await sandbox.destroy();
  },
};

// Sandbox and SandboxInfo expose the same read-only fields; pick the public
// shape explicitly so internal SDK fields can never leak into API responses.
export function toDTO(sandbox: {
  id: string;
  status: string;
  image?: string | null;
  createdAt: string;
  region: string;
  environmentId: string;
  destroyAfterIdleMinutes?: number | null;
  sleepAfterIdleMinutes?: number | null;
  failureReason?: string | null;
}): SandboxDTO {
  return {
    id: sandbox.id,
    status: sandbox.status,
    image: sandbox.image ?? null,
    createdAt: sandbox.createdAt,
    region: sandbox.region,
    environmentId: sandbox.environmentId,
    destroyAfterIdleMinutes: sandbox.destroyAfterIdleMinutes ?? null,
    sleepAfterIdleMinutes: sandbox.sleepAfterIdleMinutes ?? null,
    failureReason: sandbox.failureReason ?? null,
  };
}
