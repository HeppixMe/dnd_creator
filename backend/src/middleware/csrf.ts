import { doubleCsrf } from "csrf-csrf";
import { env, isProduction } from "../lib/env.js";

const { doubleCsrfProtection, generateToken } = doubleCsrf({
  getSecret: () => env.CSRF_SECRET,
  cookieName: isProduction ? "__Host-csrf" : "csrf-token",
  cookieOptions: {
    sameSite: "strict",
    secure: isProduction,
    path: "/",
  },
  getSessionIdentifier: (req) => req.cookies?.refreshToken ?? "anonymous",
});

export { doubleCsrfProtection, generateToken as generateCsrfToken };
