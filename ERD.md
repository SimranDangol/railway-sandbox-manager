# ERD — Sandbox Manager

## Problem

Give a user a UI to create, observe, command, and destroy ephemeral Railway
sandboxes, without ever exposing Railway credentials to the browser.

## Requirements → implementation

| Requirement | Implementation |
| --- | --- |
| Spin a container up | `POST /api/sandboxes` → `Sandbox.create({ image?, destroyAfterIdleMinutes? })` |
| Spin it down | `DELETE /api/sandboxes/:id` → `Sandbox.connect(id).destroy()` |
| Show what it's doing | `GET /api/sandboxes` (list) + `SandboxInfo.status` polled every 3s by TanStack Query; per-card command runner via `execHttp` |
| UI component | Vite + React dashboard; status badges, per-sandbox command input, stdout/stderr panel |
| Secrets stay server-side | `RAILWAY_TOKEN` read by SDK from env; browser only talks to `/api/*` |

## Data model

- **SandboxInfo** (from SDK, serialized as-is): `id`, `status`, `image`,
  `createdAt`, `region`, `environmentId`, `destroyAfterIdleMinutes`,
  `sleepAfterIdleMinutes`, `failureReason`.
- **ExecResult**: `exitCode`, `stdout`, `stderr`, `truncated`, `timedOut`.
- No local persistence — Railway is the source of truth; the UI is a cache.

## State machine (observed, not owned)

```
PROVISIONING → RUNNING ⇄ SLEEPING → DESTROYED
                    ↘ FAILED (failureReason set)
```

Transitions are driven by Railway; the client only polls. A sleeping sandbox
wakes on its next exec.

## Failure handling

- `SandboxNotFoundError` → 404 (sandbox already destroyed / wrong env)
- Token/environment/auth errors → 500 with the SDK's message (config problem)
- Everything else → 502 with the upstream message
- `execHttp` timeout → `timedOut: true` in the result, shown in the UI

## Non-goals (v1)

Streaming exec output, env-var editing, multi-sandbox orchestration,
persistent storage, auth for the app itself.
