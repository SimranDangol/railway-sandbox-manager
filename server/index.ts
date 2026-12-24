import { createApp } from "./app.ts";
import { config, validateEnv } from "./config.ts";

validateEnv();

const app = createApp();
const server = app.listen(config.port, () => {
  console.log(`sandbox manager on http://localhost:${config.port}`);
});

function shutdown(signal: string) {
  console.log(`${signal} received, shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), config.shutdownTimeoutMs).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
