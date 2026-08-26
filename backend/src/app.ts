import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { pinoHttp } from "pino-http";
import { env } from "./lib/env.js";
import { logger } from "./lib/logger.js";
import { authRouter } from "./routes/auth.js";
import { charactersRouter } from "./routes/characters.js";
import { compendiumRouter } from "./routes/compendium.js";
import { campaignsRouter } from "./routes/campaigns.js";
import { dmRouter } from "./routes/dm.js";
import { favoritesRouter } from "./routes/favorites.js";
import { sharesRouter } from "./routes/shares.js";
import { accountRouter } from "./routes/account.js";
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
  app.use(apiRateLimiter);

  // CSRF token bootstrap endpoint for the SPA to fetch before any mutating
  // request; GET requests are exempt from doubleCsrfProtection below.
  app.get("/api/csrf-token", (req, res) => {
    res.json({ csrfToken: generateCsrfToken(req, res) });
  });

  // Apply CSRF protection to all mutating requests.
  app.use((req, res, next) => {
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
  app.use("/api/favorites", favoritesRouter);
  app.use("/api", sharesRouter);
  app.use("/api/account", accountRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
