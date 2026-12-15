-- Additive fields. Existing promotions continue to work without backfilling.
ALTER TABLE "Promotion" ADD COLUMN "description" TEXT, ADD COLUMN "terms" TEXT, ADD COLUMN "voucherId" TEXT;
ALTER TABLE "Promotion" ADD CONSTRAINT "Promotion_voucherId_fkey" FOREIGN KEY ("voucherId") REFERENCES "Voucher"("id") ON DELETE SET NULL ON UPDATE CASCADE;
