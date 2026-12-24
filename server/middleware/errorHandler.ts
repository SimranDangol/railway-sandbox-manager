import type { ErrorRequestHandler } from "express";
import { SandboxNotFoundError } from "railway";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof SandboxNotFoundError) {
    res.status(404).json({ error: "sandbox not found (it may have been destroyed)" });
    return;
  }
  const message = error instanceof Error ? error.message : String(error);
  // Credential/config problems are ours, not the sandbox's — surface them clearly.
  const status = /token|environment|auth/i.test(message) ? 500 : 502;
  console.error(`upstream error (${status}): ${message}`);
  res.status(status).json({ error: message });
};
