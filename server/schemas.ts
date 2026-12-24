import { z } from "zod";
import { config } from "./config.ts";

export const sandboxIdSchema = z
  .string()
  .regex(/^[a-zA-Z0-9-]{1,64}$/, "invalid sandbox id");

export const createSandboxSchema = z.object({
  image: z.string().max(config.maxImageLength).optional(),
  destroyAfterIdleMinutes: z
    .number()
    .int()
    .min(0)
    .max(config.maxIdleMinutes)
    .optional(),
});

export const execSchema = z.object({
  command: z.string().trim().min(1).max(config.maxCommandLength),
});

export type CreateSandboxInput = z.infer<typeof createSandboxSchema>;
export type ExecInput = z.infer<typeof execSchema>;
