// Runs the API server and the Vite dev server together.
// Both are spawned as direct `node` processes (not through npm) so that
// killing them actually kills the server — on Windows, killing an npm
// wrapper can orphan the real child process and leave the port bound.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const envFile = path.join(root, ".env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

const webEnv = { ...process.env };
for (const key of [
  "RAILWAY_TOKEN",
  "RAILWAY_API_TOKEN",
  "RAILWAY_ENVIRONMENT_ID",
  "SANDBOX_MANAGER_ACCESS_TOKEN",
]) {
  delete webEnv[key];
}

const procs = [
  {
    name: "api",
    proc: spawn("node", ["server/index.ts"], { cwd: root, env: process.env }),
  },
  {
    name: "web",
    proc: spawn("node", [path.join("node_modules", "vite", "bin", "vite.js")], {
      cwd: path.join(root, "web"),
      env: webEnv,
    }),
  },
];

for (const { name, proc } of procs) {
  proc.stdout.on("data", (d) => process.stdout.write(`[${name}] ${d}`));
  proc.stderr.on("data", (d) => process.stderr.write(`[${name}] ${d}`));
  proc.on("exit", (code) => {
    console.log(`[${name}] exited with code ${code}`);
    shutdown();
  });
}

function shutdown() {
  for (const { proc } of procs) proc.kill();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
