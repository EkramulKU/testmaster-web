-- Test Master Publication (Bank Analytical Skills)
-- Neon PostgreSQL Database Schema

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
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sample_pages (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS videos (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  youtube_url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  tracking_code TEXT NOT NULL UNIQUE,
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
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'pending_verification', 'verified')),
  order_status TEXT NOT NULL DEFAULT 'pending' CHECK (order_status IN ('pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled')),
  courier_name TEXT NOT NULL DEFAULT '',
  courier_tracking_no TEXT NOT NULL DEFAULT '',
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_status_history (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_tracking_code ON orders(tracking_code);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(phone);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_order_history_order_id ON order_status_history(order_id);
