# Railway Sandbox Manager

A small web app for creating and managing ephemeral Railway Sandboxes. Use the dashboard to start a sandbox, watch its status, run a command inside it, and destroy it when you are done.

## What you can do

- Create a sandbox with Railway's default image or choose an image such as `python:3.12-slim`.
- Watch its status update automatically every three seconds.
- Run a command in a running sandbox and view its output and exit code.
- Destroy a sandbox from the dashboard.

New sandboxes are set to destroy after five minutes idle by default. You can change that when creating a sandbox.

## How it works

The browser UI is built with React and Vite. It calls a small Express API, which uses Railway's official TypeScript SDK to communicate with Railway's GraphQL API. The Railway credential stays on the server; it is never sent to the browser.

```text
Browser UI (React/Vite)
        | /api requests + access token
        v
Express API (Railway token stays server-side)
        | Railway SDK / GraphQL
        v
Railway Sandboxes
```

## Run it locally

You need Node.js 22.18 or newer and npm.

1. Install the dependencies:

   ```sh
   npm install
   npm --prefix web install
   ```

2. Create a local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Open `.env` and set both values:

   ```dotenv
   RAILWAY_TOKEN=your-project-token
   SANDBOX_MANAGER_ACCESS_TOKEN=your-separate-random-secret
   ```

   Create a Railway project token scoped to this project. Generate a separate access token with at least 32 random bytes; for example:

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   Keep both values private. `.env` is ignored by Git; do not put real credentials in `.env.example` or commit them.

4. Start the API and web app:

   ```sh
   npm run dev
   ```

5. Open [http://localhost:5173](http://localhost:5173) and enter the value of `SANDBOX_MANAGER_ACCESS_TOKEN` when prompted. The API runs on port `8787`; the Vite development server forwards `/api` requests to it.

To try the dashboard, create a sandbox, run a command such as `uname -a`, then destroy the sandbox when finished. Creating sandboxes uses your Railway project resources.

## Deploy on Railway

1. Create a Railway project and deploy this repository.
2. In the service's **Variables** settings, add:
   - `RAILWAY_TOKEN`: a Railway project token scoped to this project.
   - `SANDBOX_MANAGER_ACCESS_TOKEN`: a different random secret of at least 32 bytes.
3. Wait for the deployment to become healthy. Railway uses the build and start commands in `railway.json`; it provides `PORT` automatically.
4. Only after setting the access token, open **Settings → Networking** and generate a public domain.
5. Visit the generated domain and enter `SANDBOX_MANAGER_ACCESS_TOKEN` to unlock the dashboard.

The `/api/health` endpoint is public for Railway's health check and does not return either secret. All other API routes require the access token. Keep the public domain and access token limited to people you trust: the dashboard can create sandboxes and run commands inside them.

If you use an account or workspace token instead of a project token, set `RAILWAY_API_TOKEN` and `RAILWAY_ENVIRONMENT_ID`.

## Checks

```sh
npm test
npm run typecheck
npm --prefix web test
npm --prefix web run typecheck
npm run build
```
