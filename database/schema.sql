-- Test Master Publication (Bank Analytical Skills)
-- Neon PostgreSQL Database Schema

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  can_add_videos BOOLEAN NOT NULL DEFAULT FALSE,
  can_add_samples BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_username_lower
ON admin_users (LOWER(username));

CREATE TABLE IF NOT EXISTS admin_activity (
  id BIGSERIAL PRIMARY KEY,
  actor_id TEXT NOT NULL,
  actor_username TEXT NOT NULL,
  actor_role TEXT NOT NULL CHECK (actor_role IN ('superadmin', 'subadmin')),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL DEFAULT '',
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_activity_created
ON admin_activity (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_admin_activity_actor
ON admin_activity (actor_id, created_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS book_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  hero_badge TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_credentials TEXT NOT NULL,
  research_team TEXT NOT NULL,
  publisher_name TEXT NOT NULL,
  publisher_address TEXT NOT NULL,
  edition TEXT NOT NULL,
  total_pages INTEGER NOT NULL DEFAULT 576,
  regular_price INTEGER NOT NULL DEFAULT 800,
  sale_price INTEGER NOT NULL DEFAULT 680,
  delivery_inside_dhaka INTEGER NOT NULL DEFAULT 60,
  delivery_outside_dhaka INTEGER NOT NULL DEFAULT 120,
  bkash_number TEXT NOT NULL,
  bkash_account_type TEXT NOT NULL DEFAULT 'Personal (Send Money)',
  bkash_instructions TEXT NOT NULL,
  phone_primary TEXT NOT NULL,
  phone_secondary TEXT NOT NULL,
  facebook_page_url TEXT NOT NULL DEFAULT '',
  facebook_group_url TEXT NOT NULL DEFAULT '',
  telegram_url TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  cover_image_url TEXT NOT NULL DEFAULT '/samples/cover-title.jpg',
  stock_status TEXT NOT NULL DEFAULT 'in_stock',
  sample_pdf_download_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE book_settings ADD COLUMN IF NOT EXISTS sample_pdf_download_enabled BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS sample_pages (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sample_pdfs (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  filename TEXT NOT NULL,
  pdf_data BYTEA NOT NULL,
  page_count INTEGER NOT NULL CHECK (page_count > 0),
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS publication_people (
  id SERIAL PRIMARY KEY,
  person_type TEXT NOT NULL CHECK (person_type IN ('author', 'researcher')),
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  image_data BYTEA,
  image_mime_type TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_publication_people_type_name
ON publication_people (person_type, LOWER(full_name));

ALTER TABLE publication_people ADD COLUMN IF NOT EXISTS image_data BYTEA;
ALTER TABLE publication_people ADD COLUMN IF NOT EXISTS image_mime_type TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS videos (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  youtube_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE videos ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
ALTER TABLE videos ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE videos ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  tracking_code TEXT NOT NULL UNIQUE,
  order_number TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL,
  delivery_zone TEXT NOT NULL CHECK (delivery_zone IN ('inside_dhaka', 'outside_dhaka')),
  address TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity >= 1 AND quantity <= 50),
  unit_price INTEGER NOT NULL,
  delivery_charge INTEGER NOT NULL,
  total_amount INTEGER NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('bkash', 'cod')),
  bkash_sender_number TEXT NOT NULL DEFAULT '',
  bkash_trx_id TEXT NOT NULL DEFAULT '',
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  order_status TEXT NOT NULL DEFAULT 'pending',
  status TEXT NOT NULL DEFAULT 'pending',
  total INTEGER NOT NULL DEFAULT 0,
  delivery_fee INTEGER NOT NULL DEFAULT 0,
  transaction_id TEXT,
  book_title TEXT,
  edition_label TEXT,
  edition_id TEXT,
  courier_name TEXT NOT NULL DEFAULT '',
  courier_tracking_no TEXT NOT NULL DEFAULT '',
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_status_history (
  id SERIAL PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_code TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_number TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS district TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_zone TEXT NOT NULL DEFAULT 'outside_dhaka';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS unit_price INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_charge INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS total_amount INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS bkash_sender_number TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS bkash_trx_id TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS total INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_fee INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS transaction_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS book_title TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS edition_label TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS edition_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS courier_name TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS courier_tracking_no TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS admin_note TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_status_check;
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_quantity_check;
UPDATE orders
SET
  tracking_code = COALESCE(
    NULLIF(BTRIM(tracking_code), ''),
    'TM-' || UPPER(SUBSTRING(MD5(id), 1, 20))
  ),
  order_number = COALESCE(NULLIF(BTRIM(order_number), ''), tracking_code),
  status = CASE WHEN order_status = 'packed' THEN 'confirmed' ELSE order_status END,
  total = CASE WHEN total = 0 THEN total_amount ELSE total END,
  delivery_fee = CASE WHEN delivery_fee = 0 THEN delivery_charge ELSE delivery_fee END
WHERE tracking_code IS NULL
  OR BTRIM(tracking_code) = ''
  OR order_number IS NULL
  OR BTRIM(order_number) = '';
ALTER TABLE orders ALTER COLUMN tracking_code SET NOT NULL;
ALTER TABLE orders ALTER COLUMN order_number SET NOT NULL;

CREATE TABLE IF NOT EXISTS bkash_transaction_claims (
  transaction_id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO bkash_transaction_claims (transaction_id)
SELECT DISTINCT UPPER(BTRIM(bkash_trx_id))
FROM orders
WHERE payment_method = 'bkash' AND BTRIM(bkash_trx_id) <> ''
ON CONFLICT (transaction_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS order_track_rate_limit (
  ip_hash TEXT PRIMARY KEY,
  window_started_at TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_orders_tracking_code ON orders(tracking_code);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(phone);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_order_history_order_id ON order_status_history(order_id);
