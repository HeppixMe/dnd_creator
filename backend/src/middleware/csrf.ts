import { doubleCsrf } from "csrf-csrf";
import { env, isProduction } from "../lib/env.js";

// No getSessionIdentifier: binding the CSRF token to the refresh-token
// cookie sounds like useful defense-in-depth, but that cookie rotates on
// every /auth/refresh call (see auth/session.ts), so a token minted even
// moments earlier would fail validation on the very next mutating request -
// forcing a CSRF refetch after every single refresh. The double-submit
// cookie/header match below, combined with SameSite=Strict and the CORS
// allow-list, is already the standard, sufficient CSRF defense.
const { doubleCsrfProtection, generateToken } = doubleCsrf({
  getSecret: () => env.CSRF_SECRET,
  cookieName: isProduction ? "__Host-csrf" : "csrf-token",
  cookieOptions: {
    sameSite: "strict",
    secure: isProduction,
    path: "/",
  },
});

export { doubleCsrfProtection, generateToken as generateCsrfToken };
