-- Drop OAuth support and switch account identity from email to username.
DROP INDEX IF EXISTS "User_email_key";
DROP INDEX IF EXISTS "User_oauthProvider_oauthId_key";

ALTER TABLE "User" DROP COLUMN IF EXISTS "oauthProvider";
ALTER TABLE "User" DROP COLUMN IF EXISTS "oauthId";
ALTER TABLE "User" RENAME COLUMN "email" TO "username";
ALTER TABLE "User" ALTER COLUMN "passwordHash" SET NOT NULL;

DROP TYPE IF EXISTS "OAuthProvider";

CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
