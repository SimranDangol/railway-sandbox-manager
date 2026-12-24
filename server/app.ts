import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hasCredentials } from "./config.ts";
import { accessTokenConfigured, requireAccessToken } from "./middleware/accessAuth.ts";
import { errorHandler } from "./middleware/errorHandler.ts";
import { requestLogger } from "./middleware/requestLogger.ts";
import { sandboxesRouter } from "./routes/sandboxes.ts";
import { railway } from "./services/railway.ts";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(express.json({ limit: "100kb" }));
  app.use(requestLogger);

  const apiLimiter = rateLimit({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  });
  app.use("/api", apiLimiter);

  app.get("/api/auth/status", (_req, res) => {
    res.json({ configured: accessTokenConfigured() });
  });

  app.get("/api/health", async (_req, res) => {
    const upstream = hasCredentials ? await railway.ping() : { ok: false };
    const healthy = hasCredentials && upstream.ok;
    res.status(healthy ? 200 : 503).json({
      ok: healthy,
      configured: hasCredentials,
      upstream: upstream.ok ? "reachable" : "unreachable",
      ...(upstream.error ? { detail: upstream.error } : {}),
    });
  });

  app.use("/api", requireAccessToken);
  app.use("/api/sandboxes", sandboxesRouter);

  // JSON 404 for unknown API routes before falling through to static files.
  app.use("/api", (_req, res) => res.status(404).json({ error: "not found" }));

  const here = path.dirname(fileURLToPath(import.meta.url));
  const dist = path.join(here, "..", "web", "dist");
  app.use(express.static(dist));
  app.get(/^(?!\/api\/).*/, (_req, res) => {
    // index.html must never be cached — it references hashed asset filenames,
    // so a stale copy would pin the UI to an old build.
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(path.join(dist, "index.html"));
  });

  // Must be registered last.
  app.use(errorHandler);

  return app;
}
