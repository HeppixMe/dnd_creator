import fs from "node:fs";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
// @ts-expect-error - passport-apple ships no type declarations
import AppleStrategy from "passport-apple";
import { prisma } from "../lib/prisma.js";
import { env } from "../lib/env.js";

// OAuth providers are optional: the app runs fully on email/password if no
// client credentials are configured, so we only register strategies that
// have credentials present.

if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_CALLBACK_URL) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        callbackURL: env.GOOGLE_CALLBACK_URL,
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) {
            done(new Error("Google account has no email"));
            return;
          }
          const user = await prisma.user.upsert({
            where: { oauthProvider_oauthId: { oauthProvider: "GOOGLE", oauthId: profile.id } },
            update: { displayName: profile.displayName ?? email },
            create: {
              email,
              displayName: profile.displayName ?? email,
              oauthProvider: "GOOGLE",
              oauthId: profile.id,
            },
          });
          done(null, user);
        } catch (err) {
          done(err as Error);
        }
      }
    )
  );
}

export const googleOAuthEnabled = Boolean(
  env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_CALLBACK_URL
);

export const appleOAuthEnabled = Boolean(
  env.APPLE_CLIENT_ID && env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY_PATH
);

if (appleOAuthEnabled) {
  passport.use(
    new AppleStrategy(
      {
        clientID: env.APPLE_CLIENT_ID,
        teamID: env.APPLE_TEAM_ID,
        keyID: env.APPLE_KEY_ID,
        privateKeyLocation: env.APPLE_PRIVATE_KEY_PATH,
        callbackURL: env.APPLE_CALLBACK_URL,
        passReqToCallback: false,
      },
      async (
        _accessToken: string,
        _refreshToken: string,
        idTokenClaims: { sub: string; email?: string },
        _profile: unknown,
        done: (err: Error | null, user?: Express.User) => void
      ) => {
        try {
          const email = idTokenClaims.email;
          if (!email) {
            done(new Error("Apple account has no email"));
            return;
          }
          const user = await prisma.user.upsert({
            where: { oauthProvider_oauthId: { oauthProvider: "APPLE", oauthId: idTokenClaims.sub } },
            update: {},
            create: {
              email,
              displayName: email.split("@")[0],
              oauthProvider: "APPLE",
              oauthId: idTokenClaims.sub,
            },
          });
          done(null, user);
        } catch (err) {
          done(err as Error);
        }
      }
    )
  );
}

// Fail fast rather than silently ignoring a missing key file at request time.
if (appleOAuthEnabled && env.APPLE_PRIVATE_KEY_PATH && !fs.existsSync(env.APPLE_PRIVATE_KEY_PATH)) {
  throw new Error(`APPLE_PRIVATE_KEY_PATH does not exist: ${env.APPLE_PRIVATE_KEY_PATH}`);
}

export { passport };
