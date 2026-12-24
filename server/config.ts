export const config = {
  port: Number(process.env.PORT ?? 8787),
  listLimit: 50,
  maxCommandLength: 4000,
  maxImageLength: 255,
  maxIdleMinutes: 10080, // 7 days
  execTimeoutSec: 55,
  shutdownTimeoutMs: 10_000,
};

export const hasCredentials = Boolean(
  process.env.RAILWAY_TOKEN ?? process.env.RAILWAY_API_TOKEN
);

export function validateEnv() {
  if (hasCredentials) return;
  console.error(
    "Missing Railway credential. Set RAILWAY_TOKEN (project token) or " +
      "RAILWAY_API_TOKEN (account/workspace token, which also needs " +
      "RAILWAY_ENVIRONMENT_ID). See .env.example."
  );
  process.exit(1);
}
