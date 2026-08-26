import pino from "pino";
import { isProduction } from "./env.js";

export const logger = pino({
  level: isProduction ? "info" : "debug",
  redact: ["req.headers.authorization", "req.headers.cookie", "*.password", "*.passwordHash"],
});
