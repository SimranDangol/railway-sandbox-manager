import type { NextFunction, Request, RequestHandler, Response } from "express";

// Lets async route handlers throw into the central error middleware
// instead of requiring try/catch in every handler.
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
