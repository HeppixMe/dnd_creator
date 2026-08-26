import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { logger } from "../lib/logger.js";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Centralized error handler: never leak stack traces or internal error
// details to clients, but log full detail server-side.
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    res.status(400).json({ error: "Ungültige Eingabe.", details: err.flatten() });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  // Third-party middleware (e.g. csrf-csrf's ForbiddenError) throws
  // http-errors-shaped objects rather than our own HttpError - honor their
  // status instead of collapsing every 4xx into a 500.
  if (isHttpErrorLike(err) && err.statusCode >= 400 && err.statusCode < 500) {
    res.status(err.statusCode).json({ error: err.expose ? err.message : "Ungültige Anfrage." });
    return;
  }
  logger.error({ err, path: req.path }, "Unhandled error");
  res.status(500).json({ error: "Interner Serverfehler." });
}

function isHttpErrorLike(err: unknown): err is { statusCode: number; message: string; expose?: boolean } {
  return typeof err === "object" && err !== null && typeof (err as { statusCode?: unknown }).statusCode === "number";
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ error: "Nicht gefunden." });
}
