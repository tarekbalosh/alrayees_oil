-- Safe additive migration:
-- 1. Performance indexes for admin overview, orders, payments, and payment_events.
-- 2. Optional admin_notes column on orders (customer `notes` stays untouched).
-- 3. Expand payments.status check to permit 'refunded' alongside existing values.
-- 4. New tables: admin_credentials (DB-backed password hash + session_version + lockout),
--    admin_audit_logs (security events, masked IP, zero passwords),
--    payment_security_events (count & timestamps of rejected invalid signatures, zero secrets).

ALTER TABLE "orders"
  ADD COLUMN IF NOT EXISTS "admin_notes" TEXT;

ALTER TABLE "payments"
  DROP CONSTRAINT IF EXISTS "payments_status_valid_chk",
  ADD CONSTRAINT "payments_status_valid_chk" CHECK ("status" IN ('pending', 'success', 'failed', 'cancelled', 'refunded'));

CREATE INDEX IF NOT EXISTS "idx_orders_env_created_at" ON "orders"("env", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_payments_status_created_at" ON "payments"("status", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_payments_created_at" ON "payments"("created_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_payment_events_payment_id" ON "payment_events"("payment_id");
CREATE INDEX IF NOT EXISTS "idx_payment_events_received_at" ON "payment_events"("received_at" DESC);

CREATE TABLE IF NOT EXISTS "admin_credentials" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "username" TEXT NOT NULL DEFAULT 'admin',
  "password_hash" TEXT NOT NULL,
  "password_changed_at" TIMESTAMPTZ(6),
  "session_version" INTEGER NOT NULL DEFAULT 1,
  "failed_attempts" INTEGER NOT NULL DEFAULT 0,
  "locked_until" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "admin_credentials_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "admin_credentials_username_key" UNIQUE ("username"),
  CONSTRAINT "admin_credentials_session_version_chk" CHECK ("session_version" >= 1),
  CONSTRAINT "admin_credentials_failed_attempts_chk" CHECK ("failed_attempts" >= 0)
);

DROP TRIGGER IF EXISTS trg_admin_credentials_updated_at ON "admin_credentials";
CREATE TRIGGER trg_admin_credentials_updated_at
  BEFORE UPDATE ON "admin_credentials"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

CREATE TABLE IF NOT EXISTS "admin_audit_logs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "action" TEXT NOT NULL,
  "masked_ip" TEXT NOT NULL DEFAULT 'unknown',
  "user_agent" TEXT,
  "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "admin_audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "idx_admin_audit_logs_created_at" ON "admin_audit_logs"("created_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_admin_audit_logs_action_created_at" ON "admin_audit_logs"("action", "created_at" DESC);

CREATE TABLE IF NOT EXISTS "payment_security_events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "source" TEXT NOT NULL DEFAULT 'notification',
  "reason" TEXT NOT NULL,
  "order_number_hint" TEXT,
  "received_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "payment_security_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "idx_payment_security_events_received_at" ON "payment_security_events"("received_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_payment_security_events_reason_received" ON "payment_security_events"("reason", "received_at" DESC);
