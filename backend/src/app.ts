import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { pinoHttp } from "pino-http";
import { env } from "./lib/env.js";
import { logger } from "./lib/logger.js";
import { passport } from "./auth/passport.js";
import { authRouter } from "./routes/auth.js";
import { charactersRouter } from "./routes/characters.js";
import { compendiumRouter } from "./routes/compendium.js";
import { campaignsRouter } from "./routes/campaigns.js";
import { dmRouter } from "./routes/dm.js";
import { apiRateLimiter } from "./middleware/rateLimit.js";
import { doubleCsrfProtection, generateCsrfToken } from "./middleware/csrf.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  app.use(pinoHttp({ logger }));
  app.use(passport.initialize());
  app.use(apiRateLimiter);

  // CSRF token bootstrap endpoint for the SPA to fetch before any mutating
  // request; GET requests are exempt from doubleCsrfProtection below.
  app.get("/api/csrf-token", (req, res) => {
    res.json({ csrfToken: generateCsrfToken(req, res) });
  });

  // Apply CSRF protection to all mutating requests except the OAuth
  // callback redirects (browser-initiated top-level navigations, not fetch).
  app.use((req, res, next) => {
    if (req.path.startsWith("/api/auth/google") || req.path.startsWith("/api/auth/apple")) {
      next();
      return;
    }
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      next();
      return;
    }
    doubleCsrfProtection(req, res, next);
  });

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

  app.use("/api/auth", authRouter);
  app.use("/api/characters", charactersRouter);
  app.use("/api/compendium", compendiumRouter);
  app.use("/api/campaigns", campaignsRouter);
  app.use("/api/dm", dmRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
