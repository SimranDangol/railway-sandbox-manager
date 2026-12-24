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

test("unknown API route returns JSON 404", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/does-not-exist`);
    assert.equal(res.status, 404);
    assert.ok((await json(res)).error);
  });
});

test("POST /api/sandboxes rejects a non-string image", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/sandboxes`, {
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
    const res = await fetch(`${base}/api/sandboxes`, {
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
      const res = await fetch(`${base}${path}`, { method: "DELETE" });
      assert.equal(res.status, 400, path);
    }
  });
});

test("POST exec rejects empty and oversized commands", async () => {
  await withServer(async (base) => {
    const id = "abc123";
    for (const command of ["", "   ", "x".repeat(4001)]) {
      const res = await fetch(`${base}/api/sandboxes/${id}/exec`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command }),
      });
      assert.equal(res.status, 400, `command length ${command.length}`);
    }
  });
});
