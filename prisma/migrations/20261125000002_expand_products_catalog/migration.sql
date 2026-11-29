-- Expand `products` table to store the full storefront catalog without deleting any existing data.

ALTER TABLE "products" RENAME COLUMN "active" TO "is_active";

ALTER TABLE "products"
  ADD COLUMN IF NOT EXISTS "description" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "image_path" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "container_sizes_l" INTEGER[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS "min_order_qty" NUMERIC(14, 3) NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "stock_status" TEXT NOT NULL DEFAULT 'in_stock',
  ADD COLUMN IF NOT EXISTS "stock_qty" NUMERIC(14, 3) NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS "low_stock_threshold" NUMERIC(14, 3) NOT NULL DEFAULT 25,
  ADD COLUMN IF NOT EXISTS "sort_order" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "details" JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE "products"
  DROP CONSTRAINT IF EXISTS "products_min_order_qty_positive_chk",
  ADD CONSTRAINT "products_min_order_qty_positive_chk" CHECK ("min_order_qty" > 0),
  DROP CONSTRAINT IF EXISTS "products_stock_status_valid_chk",
  ADD CONSTRAINT "products_stock_status_valid_chk" CHECK ("stock_status" IN ('in_stock', 'low', 'out')),
  DROP CONSTRAINT IF EXISTS "products_stock_qty_nonneg_chk",
  ADD CONSTRAINT "products_stock_qty_nonneg_chk" CHECK ("stock_qty" >= 0),
  DROP CONSTRAINT IF EXISTS "products_low_stock_threshold_nonneg_chk",
  ADD CONSTRAINT "products_low_stock_threshold_nonneg_chk" CHECK ("low_stock_threshold" >= 0);

CREATE INDEX IF NOT EXISTS "idx_products_active_sort" ON "products"("is_active", "sort_order");
CREATE INDEX IF NOT EXISTS "idx_products_category" ON "products"("category");
