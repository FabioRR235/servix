-- Phase 2: email verification, pending appointment expiration, client magic link, reminder opt-out
ALTER TABLE "users"
  ADD COLUMN "emailVerifiedAt" TIMESTAMP(3),
  ADD COLUMN "emailVerifyTokenHash" TEXT;

CREATE UNIQUE INDEX "users_emailVerifyTokenHash_key" ON "users"("emailVerifyTokenHash");

ALTER TABLE "clients"
  ADD COLUMN "remindersOptOut" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "appointments"
  ADD COLUMN "pendingExpiresAt" TIMESTAMP(3),
  ADD COLUMN "manageTokenHash" TEXT;

CREATE UNIQUE INDEX "appointments_manageTokenHash_key" ON "appointments"("manageTokenHash");
