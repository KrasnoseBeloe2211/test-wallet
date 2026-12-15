UPDATE "transactions"
SET "idempotencyKey" = 'legacy:transaction:' || "id"::text
WHERE "idempotencyKey" IS NULL;

ALTER TABLE "transactions"
ALTER COLUMN "idempotencyKey" SET NOT NULL;