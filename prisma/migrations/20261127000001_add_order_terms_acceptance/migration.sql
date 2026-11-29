-- Safe additive migration: record explicit legal policy acceptance timestamp and version on orders.
-- Existing rows remain untouched (nullable columns); all new checkout orders populate both fields.

ALTER TABLE "orders"
  ADD COLUMN IF NOT EXISTS "terms_accepted_at" TIMESTAMPTZ(6),
  ADD COLUMN IF NOT EXISTS "terms_version" TEXT;
