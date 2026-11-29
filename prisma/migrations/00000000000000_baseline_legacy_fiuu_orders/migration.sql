-- Baseline migration representing the pre-existing legacy `fiuu_orders` table.
-- Marked as applied via `prisma migrate resolve --applied 00000000000000_baseline_legacy_fiuu_orders`.
-- `fiuu_orders` is intentionally kept untouched as a read-only backup.
CREATE TABLE IF NOT EXISTS "fiuu_orders" (
    "id" TEXT NOT NULL,
    "payment_status" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "total_amount" NUMERIC(12, 2) NOT NULL,
    "tran_id" TEXT,
    "data" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fiuu_orders_pkey" PRIMARY KEY ("id")
);
