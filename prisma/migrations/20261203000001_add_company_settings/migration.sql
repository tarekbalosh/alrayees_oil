-- Add singleton company_settings table for admin-managed company identity, contact, address, hours, social, and legal info.
CREATE TABLE IF NOT EXISTS "company_settings" (
  "id" TEXT NOT NULL,
  "data" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "updated_by" TEXT NOT NULL DEFAULT 'admin',
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "company_settings_pkey" PRIMARY KEY ("id")
);
