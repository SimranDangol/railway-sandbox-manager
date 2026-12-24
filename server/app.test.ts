import test from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { createApp } from "./app.ts";

// Boots the real express app on an ephemeral port and runs `fn` against it.
// Tests only exercise paths that fail validation before reaching the Railway
// SDK, so no credentials or network are needed.
async function withServer(fn: (base: string) => Promise<void>) {
  const server: Server = createApp().listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address() as AddressInfo;
  try {
    await fn(`http://localhost:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

const json = async (res: Response) => (await res.json()) as Record<string, unknown>;

const testAccessToken = "test-access-token-that-is-at-least-32-bytes";
process.env.SANDBOX_MANAGER_ACCESS_TOKEN = testAccessToken;

function authorizedFetch(base: string, path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${testAccessToken}`);
  return fetch(`${base}${path}`, { ...init, headers });
}

const hasCredentialsInTestEnv = Boolean(
  process.env.RAILWAY_TOKEN ?? process.env.RAILWAY_API_TOKEN
);

test("GET /api/health reports unconfigured without credentials", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/health`);
    // No RAILWAY_TOKEN in the test env → not configured → 503.
    assert.equal(res.status, hasCredentialsInTestEnv ? 200 : 503);
    const body = await json(res);
    assert.equal(body.configured, hasCredentialsInTestEnv);
    assert.equal(typeof body.upstream, "string");
  });
});

test("GET /api/auth/status reports whether access is configured", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/auth/status`);
    assert.equal(res.status, 200);
    assert.deepEqual(await json(res), { configured: true });
  });
});

test("sandbox APIs reject requests without the bearer token", async () => {
  await withServer(async (base) => {
    const missing = await fetch(`${base}/api/sandboxes`);
    assert.equal(missing.status, 401);

    const wrong = await fetch(`${base}/api/sandboxes`, {
      headers: { Authorization: "Bearer wrong-token" },
    });
    assert.equal(wrong.status, 401);
  });
});

test("sandbox APIs fail closed when the access token is not configured", async () => {
  const previous = process.env.SANDBOX_MANAGER_ACCESS_TOKEN;
  delete process.env.SANDBOX_MANAGER_ACCESS_TOKEN;
  try {
    await withServer(async (base) => {
      const status = await fetch(`${base}/api/auth/status`);
      assert.deepEqual(await json(status), { configured: false });

      const res = await fetch(`${base}/api/sandboxes`);
      assert.equal(res.status, 503);
    });
  } finally {
    if (previous === undefined) delete process.env.SANDBOX_MANAGER_ACCESS_TOKEN;
    else process.env.SANDBOX_MANAGER_ACCESS_TOKEN = previous;
  }
});

test("unknown API route returns JSON 404", async () => {
  await withServer(async (base) => {
    const res = await authorizedFetch(base, "/api/does-not-exist");
    assert.equal(res.status, 404);
    assert.ok((await json(res)).error);
  });
});

test("POST /api/sandboxes rejects a non-string image", async () => {
  await withServer(async (base) => {
    const res = await authorizedFetch(base, "/api/sandboxes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: 42 }),
    });
    assert.equal(res.status, 400);
    assert.ok((await json(res)).error);
  });
});

test("POST /api/sandboxes rejects out-of-range idle minutes", async () => {
  await withServer(async (base) => {
    const res = await authorizedFetch(base, "/api/sandboxes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ destroyAfterIdleMinutes: -5 }),
    });
    assert.equal(res.status, 400);
  });
});

test("routes reject malformed sandbox ids before touching the SDK", async () => {
  await withServer(async (base) => {
    for (const path of [
      "/api/sandboxes/bad%20id",
      `/api/sandboxes/${"x".repeat(65)}`,
    ]) {
      const res = await authorizedFetch(base, path, { method: "DELETE" });
      assert.equal(res.status, 400, path);
    }
  });
});

test("POST exec rejects empty and oversized commands", async () => {
  await withServer(async (base) => {
    const id = "abc123";
    for (const command of ["", "   ", "x".repeat(4001)]) {
      const res = await authorizedFetch(base, `/api/sandboxes/${id}/exec`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command }),
      });
      assert.equal(res.status, 400, `command length ${command.length}`);
    }
  });
});
