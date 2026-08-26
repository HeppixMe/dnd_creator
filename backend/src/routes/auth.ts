import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { logger } from "../lib/logger.js";
import { hashPassword, verifyPassword, isPasswordStrongEnough } from "../auth/password.js";
import { issueSession, revokeRefreshToken } from "../auth/session.js";
import { hashRefreshToken, REFRESH_COOKIE_NAME } from "../auth/tokens.js";
import { passport, googleOAuthEnabled, appleOAuthEnabled } from "../auth/passport.js";
import { authRateLimiter } from "../middleware/rateLimit.js";
import { requireAuth, type AuthedRequest } from "../middleware/requireAuth.js";
import { env } from "../lib/env.js";

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().email().max(254),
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

    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      // Generic message - do not reveal whether the email is registered.
      res.status(400).json({ error: "Registrierung nicht möglich. Bitte Angaben prüfen." });
      return;
    }

    const passwordHash = await hashPassword(body.password);
    const user = await prisma.user.create({
      data: { email: body.email, passwordHash, displayName: body.displayName },
    });

    await prisma.auditLog.create({ data: { userId: user.id, event: "register", ip: req.ip } });

    const accessToken = await issueSession(res, user.id);
    res.status(201).json({ accessToken, user: { id: user.id, email: user.email, displayName: user.displayName } });
  } catch (err) {
    next(err);
  }
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(200),
});

authRouter.post("/login", authRateLimiter, async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: body.email } });

    const genericError = () => res.status(401).json({ error: "Email oder Passwort ist falsch." });

    if (!user || !user.passwordHash) {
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
    res.json({ accessToken, user: { id: user.id, email: user.email, displayName: user.displayName } });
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

authRouter.get("/me", requireAuth, async (req: AuthedRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) {
      res.status(404).json({ error: "Nutzer nicht gefunden." });
      return;
    }
    res.json({ id: user.id, email: user.email, displayName: user.displayName });
  } catch (err) {
    next(err);
  }
});

authRouter.get("/providers", (_req, res) => {
  res.json({ google: googleOAuthEnabled, apple: appleOAuthEnabled });
});

// --- OAuth ---

if (googleOAuthEnabled) {
  authRouter.get("/google", passport.authenticate("google", { scope: ["profile", "email"], session: false }));
  authRouter.get(
    "/google/callback",
    passport.authenticate("google", { session: false, failureRedirect: `${env.CORS_ORIGIN}/login?error=oauth` }),
    async (req, res) => {
      const user = req.user as { id: string } | undefined;
      if (!user) {
        res.redirect(`${env.CORS_ORIGIN}/login?error=oauth`);
        return;
      }
      await issueSession(res, user.id);
      res.redirect(`${env.CORS_ORIGIN}/auth/callback`);
    }
  );
}

if (appleOAuthEnabled) {
  authRouter.get("/apple", passport.authenticate("apple", { session: false }));
  authRouter.post(
    "/apple/callback",
    passport.authenticate("apple", { session: false, failureRedirect: `${env.CORS_ORIGIN}/login?error=oauth` }),
    async (req, res) => {
      const user = req.user as { id: string } | undefined;
      if (!user) {
        res.redirect(`${env.CORS_ORIGIN}/login?error=oauth`);
        return;
      }
      await issueSession(res, user.id);
      res.redirect(`${env.CORS_ORIGIN}/auth/callback`);
    }
  );
}

logger.info(
  { googleOAuthEnabled, appleOAuthEnabled },
  "Auth router initialized"
);
