import type { Response } from "express";
import { prisma } from "../lib/prisma.js";
import { isProduction } from "../lib/env.js";
import {
  generateRefreshToken,
  signAccessToken,
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_MAX_AGE_MS,
} from "./tokens.js";

// Issues a fresh access token + rotated refresh token (persisted as a hash)
// and sets the refresh token as an httpOnly cookie on the response.
export async function issueSession(res: Response, userId: string) {
  const { token, hash, expiresAt } = generateRefreshToken();

  await prisma.refreshToken.create({
    data: { userId, tokenHash: hash, expiresAt },
  });

  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    maxAge: REFRESH_COOKIE_MAX_AGE_MS,
    path: "/api/auth",
  });

  return signAccessToken(userId);
}

export async function revokeRefreshToken(hash: string) {
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
