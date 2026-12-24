import { Router } from "express";
import { asyncHandler } from "../middleware/asyncHandler.ts";
import { railway, toDTO } from "../services/railway.ts";
import { createSandboxSchema, execSchema, sandboxIdSchema } from "../schemas.ts";

function firstIssue(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? "invalid request";
}

export const sandboxesRouter = Router();

sandboxesRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const sandboxes = await railway.listSandboxes();
    res.json({ sandboxes: sandboxes.map(toDTO) });
  })
);

sandboxesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const parsed = createSandboxSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: firstIssue(parsed.error) });
      return;
    }
    const sandbox = await railway.createSandbox(parsed.data);
    res.status(201).json(toDTO(sandbox));
  })
);

sandboxesRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = sandboxIdSchema.safeParse(req.params.id);
    if (!id.success) {
      res.status(400).json({ error: firstIssue(id.error) });
      return;
    }
    res.json(toDTO(await railway.getSandbox(id.data)));
  })
);

sandboxesRouter.post(
  "/:id/exec",
  asyncHandler(async (req, res) => {
    const id = sandboxIdSchema.safeParse(req.params.id);
    if (!id.success) {
      res.status(400).json({ error: firstIssue(id.error) });
      return;
    }
    const parsed = execSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: firstIssue(parsed.error) });
      return;
    }
    res.json(await railway.runCommand(id.data, parsed.data.command));
  })
);

sandboxesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = sandboxIdSchema.safeParse(req.params.id);
    if (!id.success) {
      res.status(400).json({ error: firstIssue(id.error) });
      return;
    }
    await railway.destroySandbox(id.data);
    res.json({ ok: true });
  })
);
