
-- PRJ-P6-BD2-2.6 (#714)
-- Add Product.createdAt for deterministic bestseller fallback.
--
-- Existing products share a technical migration timestamp.
-- This timestamp is NOT their historical creation date.
-- Do not infer historical dates from UUIDs or content edits.
--
-- New products receive the creation timestamp by default.
-- Product updates and repeated seed runs must preserve it.

BEGIN;

ALTER TABLE "Product"
ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL
DEFAULT CURRENT_TIMESTAMP;

COMMIT;
