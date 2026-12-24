# Sandbox Manager

A small full-stack app that spins Railway [Sandboxes](https://docs.railway.com/) up and down through Railway's official GraphQL API, with a UI that shows each sandbox's lifecycle status and lets you run commands inside it.

Built as a take-home for Railway's Senior Full-Stack Engineer (Product) role.

## What it does

- **Spin up** — create an ephemeral sandbox (optionally from an image like `python:3.12-slim`)
- **Watch** — polls the API every 3s so status transitions (`PROVISIONING` → `RUNNING` → `SLEEPING` / `FAILED`) show up live
- **Run** — execute a command inside a sandbox and see stdout/stderr/exit code
- **Spin down** — destroy a sandbox

## Stack

- **API**: Node 22+ (runs TypeScript directly, no build step), Express, [`railway`](https://www.npmjs.com/package/railway) (Railway's official TypeScript SDK — typed GraphQL under the hood)
- **Web**: Vite + React 19 + TypeScript, TanStack Query (server state + polling), TanStack Router
- **Deploy**: the app itself runs on Railway and serves the built frontend

## Run locally

```bash
npm install
npm --prefix web install
cp .env.example .env   # fill in RAILWAY_TOKEN
npm run dev            # API on :8787, web on :5173 (proxies /api)
```

Or build once and run everything from the API:

```bash
npm run build
npm start              # serves web/dist + /api on :8787
```

## Auth / secrets

The `RAILWAY_TOKEN` env var is read by the SDK directly — it never reaches the browser. A **project token** (recommended) needs nothing else; an account/workspace token additionally needs `RAILWAY_ENVIRONMENT_ID`. See `.env.example`.

## Deploy on Railway

1. New project → deploy this repo.
2. Set env vars: `RAILWAY_TOKEN` (project token), and `PORT` is injected automatically.
3. `railway.json` handles build (`vite build`) and start (`node server/index.ts`, which also serves the static frontend).

## Notes / extensions

- Polling is deliberately simple (`refetchInterval`). Railway's own dashboard uses websocket subscriptions for this — a natural next step.
- `execHttp` is capped at ~16KB per stream and 10min; `sandbox.exec()` streams unbounded output over a websocket for heavier workloads.
- Sandboxes support checkpoints, forks, templates, private networking, and published domains — all reachable through the same SDK.
