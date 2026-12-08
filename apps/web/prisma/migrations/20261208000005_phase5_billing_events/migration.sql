-- Phase 5: Idempotent Mercado Pago BillingEvent table
CREATE TABLE "billing_events" (
  "id" TEXT NOT NULL,
  "externalEventId" TEXT NOT NULL,
  "topic" TEXT NOT NULL,
  "resourceId" TEXT NOT NULL,
  "businessId" TEXT,
  "payload" JSONB NOT NULL,
  "processedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "billing_events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "billing_events_externalEventId_key" ON "billing_events"("externalEventId");
CREATE INDEX "billing_events_businessId_createdAt_idx" ON "billing_events"("businessId", "createdAt");
