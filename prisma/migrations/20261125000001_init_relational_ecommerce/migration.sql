-- Relational e-commerce schema created alongside legacy `fiuu_orders` (which is NOT modified or dropped).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. customers
CREATE TABLE IF NOT EXISTS "customers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "full_name" TEXT NOT NULL,
    "company" TEXT,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "idx_customers_email" ON "customers"("email");

-- 2. orders
CREATE TABLE IF NOT EXISTS "orders" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_number" TEXT NOT NULL,
    "customer_id" UUID NOT NULL,
    "ship_country" TEXT NOT NULL,
    "ship_address" TEXT NOT NULL,
    "ship_city" TEXT NOT NULL,
    "ship_postal_code" TEXT,
    "notes" TEXT,
    "env" TEXT NOT NULL DEFAULT 'sandbox',
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "subtotal" NUMERIC(14, 2) NOT NULL,
    "total_amount" NUMERIC(14, 2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paid_at" TIMESTAMPTZ(6),

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "orders_order_number_key" UNIQUE ("order_number"),
    CONSTRAINT "orders_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "orders_subtotal_positive_chk" CHECK ("subtotal" > 0),
    CONSTRAINT "orders_total_positive_chk" CHECK ("total_amount" > 0),
    CONSTRAINT "orders_status_valid_chk" CHECK ("status" IN ('pending', 'paid', 'failed', 'cancelled', 'refunded'))
);

CREATE INDEX IF NOT EXISTS "idx_orders_status" ON "orders"("status");
CREATE INDEX IF NOT EXISTS "idx_orders_created_at" ON "orders"("created_at");

-- 3. order_items
CREATE TABLE IF NOT EXISTS "order_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_id" UUID NOT NULL,
    "product_slug" TEXT NOT NULL,
    "product_name" TEXT NOT NULL,
    "product_image" TEXT,
    "unit_type" TEXT NOT NULL,
    "container_size_l" INTEGER,
    "quantity" NUMERIC(14, 3) NOT NULL,
    "quantity_kg" NUMERIC(14, 3),
    "total_liters" NUMERIC(14, 3),
    "unit_price" NUMERIC(14, 2) NOT NULL,
    "line_total" NUMERIC(14, 2) NOT NULL,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "order_items_unit_type_chk" CHECK ("unit_type" IN ('liter_container', 'mt', 'kg')),
    CONSTRAINT "order_items_container_size_chk" CHECK ("container_size_l" IS NULL OR "container_size_l" > 0),
    CONSTRAINT "order_items_quantity_positive_chk" CHECK ("quantity" > 0),
    CONSTRAINT "order_items_quantity_kg_positive_chk" CHECK ("quantity_kg" IS NULL OR "quantity_kg" > 0),
    CONSTRAINT "order_items_total_liters_positive_chk" CHECK ("total_liters" IS NULL OR "total_liters" > 0),
    CONSTRAINT "order_items_unit_price_positive_chk" CHECK ("unit_price" > 0),
    CONSTRAINT "order_items_line_total_positive_chk" CHECK ("line_total" > 0)
);

CREATE INDEX IF NOT EXISTS "idx_order_items_order_id" ON "order_items"("order_id");

-- 4. payments
CREATE TABLE IF NOT EXISTS "payments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_id" UUID NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'fiuu',
    "tran_id" TEXT,
    "amount" NUMERIC(14, 2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "appcode" TEXT,
    "channel" TEXT,
    "paydate" TEXT,
    "error_code" TEXT,
    "error_desc" TEXT,
    "raw_response" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "payments_tran_id_key" UNIQUE ("tran_id"),
    CONSTRAINT "payments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "payments_amount_positive_chk" CHECK ("amount" > 0),
    CONSTRAINT "payments_status_valid_chk" CHECK ("status" IN ('pending', 'success', 'failed', 'cancelled'))
);

CREATE INDEX IF NOT EXISTS "idx_payments_order_id" ON "payments"("order_id");

-- 5. payment_events
CREATE TABLE IF NOT EXISTS "payment_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "order_id" UUID NOT NULL,
    "payment_id" UUID,
    "event_key" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'notification',
    "payload" JSONB NOT NULL,
    "received_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_events_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "payment_events_event_key_key" UNIQUE ("event_key"),
    CONSTRAINT "payment_events_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "payment_events_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "idx_payment_events_order_id" ON "payment_events"("order_id");

-- 6. products (optional table created now; data/pricing.js remains the active price source)
CREATE TABLE IF NOT EXISTS "products" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "unit_type" TEXT NOT NULL,
    "unit_price" NUMERIC(14, 2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "products_slug_key" UNIQUE ("slug"),
    CONSTRAINT "products_unit_type_chk" CHECK ("unit_type" IN ('liter_container', 'mt', 'kg')),
    CONSTRAINT "products_unit_price_positive_chk" CHECK ("unit_price" > 0)
);

-- Automatic updated_at trigger function
CREATE OR REPLACE FUNCTION set_updated_at_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_orders_updated_at ON "orders";
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON "orders"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_payments_updated_at ON "payments";
CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON "payments"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();

DROP TRIGGER IF EXISTS trg_products_updated_at ON "products";
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON "products"
  FOR EACH ROW EXECUTE FUNCTION set_updated_at_timestamp();
