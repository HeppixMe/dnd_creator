import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { logger } from "../lib/logger.js";
import { hashPassword, verifyPassword, isPasswordStrongEnough } from "../auth/password.js";
import { issueSession, revokeRefreshToken } from "../auth/session.js";
import { hashRefreshToken, generateOpaqueToken, REFRESH_COOKIE_NAME } from "../auth/tokens.js";
import { authRateLimiter } from "../middleware/rateLimit.js";
import { requireAuth, type AuthedRequest } from "../middleware/requireAuth.js";
import { env } from "../lib/env.js";

export const authRouter = Router();

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1h

const usernameSchema = z
  .string()
  .min(3)
  .max(32)
  .regex(/^[a-zA-Z0-9_-]+$/, "Nur Buchstaben, Zahlen, - und _ erlaubt.");

const registerSchema = z.object({
  username: usernameSchema,
  password: z.string().min(10).max(200),
  displayName: z.string().min(1).max(80),
});

authRouter.post("/register", authRateLimiter, async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);

    if (!isPasswordStrongEnough(body.password)) {
      res.status(400).json({ error: "Passwort zu schwach (mind. 10 Zeichen)." });
      return;
    }

    const existing = await prisma.user.findUnique({ where: { username: body.username } });
    if (existing) {
      // Generic message - do not reveal whether the username is taken.
      res.status(400).json({ error: "Registrierung nicht möglich. Bitte Angaben prüfen." });
      return;
    }

    const passwordHash = await hashPassword(body.password);
    const user = await prisma.user.create({
      data: { username: body.username, passwordHash, displayName: body.displayName },
    });

    await prisma.auditLog.create({ data: { userId: user.id, event: "register", ip: req.ip } });

    const accessToken = await issueSession(res, user.id);
    res.status(201).json({ accessToken, user: { id: user.id, username: user.username, displayName: user.displayName } });
  } catch (err) {
    next(err);
  }
});

const loginSchema = z.object({
  username: z.string().min(1).max(32),
  password: z.string().min(1).max(200),
});

authRouter.post("/login", authRateLimiter, async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { username: body.username } });

    const genericError = () => res.status(401).json({ error: "Nutzername oder Passwort ist falsch." });

    if (!user) {
      genericError();
      return;
    }

    const valid = await verifyPassword(user.passwordHash, body.password);
    if (!valid) {
      await prisma.auditLog.create({ data: { userId: user.id, event: "login_failed", ip: req.ip } });
      genericError();
      return;
    }

    await prisma.auditLog.create({ data: { userId: user.id, event: "login_success", ip: req.ip } });
    const accessToken = await issueSession(res, user.id);
    res.json({ accessToken, user: { id: user.id, username: user.username, displayName: user.displayName } });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/refresh", async (req, res, next) => {
  try {
    const token: string | undefined = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!token) {
      res.status(401).json({ error: "Keine Sitzung." });
      return;
    }

    const hash = hashRefreshToken(token);
    const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hash } });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      res.status(401).json({ error: "Sitzung abgelaufen." });
      return;
    }

    // Rotate: revoke the used refresh token and issue a new one, so a
    // stolen-but-already-used token can't be replayed.
    await revokeRefreshToken(hash);
    const accessToken = await issueSession(res, stored.userId);
    res.json({ accessToken });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/logout", async (req, res, next) => {
  try {
    const token: string | undefined = req.cookies?.[REFRESH_COOKIE_NAME];
    if (token) {
      await revokeRefreshToken(hashRefreshToken(token));
    }
    res.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/auth" });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

// --- Password reset ---
// No SMTP service is configured in this environment, so the reset link is
// logged server-side instead of emailed - a real deployment would wire a
// mail provider in here and send resetUrl to the user instead.

const resetRequestSchema = z.object({ username: z.string().min(1).max(32) });

authRouter.post("/password-reset/request", authRateLimiter, async (req, res, next) => {
  try {
    const body = resetRequestSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { username: body.username } });
    // Always respond the same way regardless of whether the account exists,
    // so this endpoint can't be used to enumerate registered usernames.
    if (user) {
      const { token, hash } = generateOpaqueToken();
      await prisma.user.update({
        where: { id: user.id },
        data: { resetTokenHash: hash, resetTokenExpiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS) },
      });
      logger.info({ userId: user.id, resetUrl: `${env.CORS_ORIGIN}/reset-password?token=${token}` }, "password reset link (no mail service configured)");
      await prisma.auditLog.create({ data: { userId: user.id, event: "password_reset_requested", ip: req.ip } });
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

const resetConfirmSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(10).max(200),
});

authRouter.post("/password-reset/confirm", authRateLimiter, async (req, res, next) => {
  try {
    const body = resetConfirmSchema.parse(req.body);
    if (!isPasswordStrongEnough(body.password)) {
      res.status(400).json({ error: "Passwort zu schwach (mind. 10 Zeichen)." });
      return;
    }
    const hash = hashRefreshToken(body.token);
    const user = await prisma.user.findFirst({ where: { resetTokenHash: hash } });
    if (!user || !user.resetTokenExpiresAt || user.resetTokenExpiresAt < new Date()) {
      res.status(400).json({ error: "Link ungültig oder abgelaufen." });
      return;
    }
    const passwordHash = await hashPassword(body.password);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, resetTokenHash: null, resetTokenExpiresAt: null },
    });
    // A password reset invalidates every existing session, not just the
    // one that requested it - the whole point is to lock out a possible
    // attacker who had been using the old password.
    await prisma.refreshToken.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
    await prisma.auditLog.create({ data: { userId: user.id, event: "password_reset_completed", ip: req.ip } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

authRouter.get("/me", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) {
      res.status(404).json({ error: "Nutzer nicht gefunden." });
      return;
    }
    res.json({ id: user.id, username: user.username, displayName: user.displayName });
  } catch (err) {
    next(err);
  }
});

logger.info({}, "Auth router initialized");
