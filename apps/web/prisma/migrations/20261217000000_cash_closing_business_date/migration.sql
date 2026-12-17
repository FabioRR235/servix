-- AlterTable: add businessDate to cash_closings and enforce one closing per business per day
ALTER TABLE "cash_closings" ADD COLUMN "businessDate" DATE;

-- Backfill existing rows using the business timezone
UPDATE "cash_closings" cc
SET "businessDate" = (cc."startsAt" AT TIME ZONE COALESCE(b."timezone", 'America/Sao_Paulo'))::date
FROM "businesses" b
WHERE cc."businessId" = b."id"
  AND cc."businessDate" IS NULL;

-- Deduplicate any pre-existing same-day closings before adding unique index (keep most recent)
DELETE FROM "cash_closings" a
USING "cash_closings" b
WHERE a."businessId" = b."businessId"
  AND a."businessDate" = b."businessDate"
  AND a."createdAt" < b."createdAt";

ALTER TABLE "cash_closings" ALTER COLUMN "businessDate" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "cash_closings_businessId_businessDate_key" ON "cash_closings"("businessId", "businessDate");
