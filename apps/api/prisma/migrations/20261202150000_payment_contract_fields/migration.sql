ALTER TABLE "Payment"
  ADD COLUMN "responseCode" TEXT,
  ADD COLUMN "rawPayload" JSONB NOT NULL DEFAULT '{}'::jsonb;
