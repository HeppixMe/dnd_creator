import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "../auth/tokens.js";

export interface AuthedRequest extends Request {
  userId?: string;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;

  if (!token) {
    res.status(401).json({ error: "Nicht angemeldet." });
    return;
  }

  const payload = verifyAccessToken(token);
  if (!payload) {
    res.status(401).json({ error: "Sitzung abgelaufen." });
    return;
  }

  req.userId = payload.sub;
  next();
}
