import { timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";

const MIN_ACCESS_TOKEN_BYTES = 32;

export function accessTokenConfigured(): boolean {
  const token = process.env.SANDBOX_MANAGER_ACCESS_TOKEN;
  return token !== undefined && Buffer.byteLength(token, "utf8") >= MIN_ACCESS_TOKEN_BYTES;
}

export const requireAccessToken: RequestHandler = (req, res, next) => {
  const expected = process.env.SANDBOX_MANAGER_ACCESS_TOKEN;
  if (!expected || Buffer.byteLength(expected, "utf8") < MIN_ACCESS_TOKEN_BYTES) {
    res.status(503).json({ error: "Service access authentication is not configured" });
    return;
  }

  const supplied = /^Bearer\s+(.+)$/i.exec(req.get("authorization") ?? "")?.[1] ?? "";
  const expectedBytes = Buffer.from(expected, "utf8");
  const suppliedBytes = Buffer.from(supplied, "utf8");
  if (
    suppliedBytes.length !== expectedBytes.length ||
    !timingSafeEqual(suppliedBytes, expectedBytes)
  ) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  next();
};
