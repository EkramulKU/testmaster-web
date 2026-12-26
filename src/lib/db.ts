import fs from "fs";
import path from "path";
import { cache } from "react";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import {
  DEFAULT_ISBN,
  normalizePaymentMethods,
} from "./utils";
import type {
  BookSettings,
  PublicationPerson,
  SamplePageImage,
  SamplePdf,
  VideoItem,
} from "./types";

export const PUBLIC_BOOK_CACHE_TAG = "public-book-data";
const CURRENT_SCHEMA_MIGRATION = "schema_v5_webp_sample_pages";
const DEFAULT_COVER_IMAGE = "/samples/book-front.webp";

let schemaReady = false;
let schemaPromise: Promise<void> | null = null;
let cachedSqlUrl = "";
let cachedSqlClient: NeonQueryFunction<false, false> | null = null;

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL এনভায়রনমেন্ট ভেরিয়েবল সেট করা হয়নি। Neon ডেটাবেসের কানেকশন স্ট্রিং যোগ করুন।"
    );
  }
  if (!cachedSqlClient || cachedSqlUrl !== url) {
    cachedSqlClient = neon(url);
    cachedSqlUrl = url;
  }
  return cachedSqlClient;
}

export async function ensureSchema(): Promise<void> {
  if (schemaReady) return;
  if (schemaPromise) return schemaPromise;

  schemaPromise = runEnsureSchema().finally(() => {
    schemaPromise = null;
  });
  return schemaPromise;
}

async function runEnsureSchema(): Promise<void> {
  if (schemaReady) return;
  const sql = getSql();

  try {
    const readyRows = await sql`
      SELECT 1
      FROM testmaster_schema_migrations
      WHERE migration_key = ${CURRENT_SCHEMA_MIGRATION}
      LIMIT 1
    `;
    if (readyRows.length > 0) {
      schemaReady = true;
      return;
    }
  } catch {
    // Migration table does not exist yet on a brand-new database; continue full setup.
  }
  const legacyOrderSchemaRows = await sql`
    SELECT EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'orders'
        AND column_name = 'order_number'
    ) AS has_legacy_order_number
  `;
  const hasLegacyOrderSchema = Boolean(
    legacyOrderSchemaRows[0]?.has_legacy_order_number
  );

  await sql`
    CREATE TABLE IF NOT EXISTS testmaster_schema_migrations (
      migration_key TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'subadmin' CHECK (role IN ('superadmin', 'subadmin')),
      can_add_videos BOOLEAN NOT NULL DEFAULT FALSE,
      can_add_samples BOOLEAN NOT NULL DEFAULT FALSE,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_by TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'subadmin'`;
  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_username_lower
    ON admin_users (LOWER(username))
  `;
  await sql`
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
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_admin_activity_created ON admin_activity (created_at DESC, id DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_admin_activity_actor ON admin_activity (actor_id, created_at DESC, id DESC)`;
  const legacyMigrationRows = await sql`
    SELECT migration_key
    FROM testmaster_schema_migrations
    WHERE migration_key = 'legacy_orders_v1'
  `;
  const needsLegacyOrderMigration =
    hasLegacyOrderSchema && legacyMigrationRows.length === 0;

  await sql`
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
    )
  `;

  await sql`ALTER TABLE book_settings ADD COLUMN IF NOT EXISTS sample_pdf_download_enabled BOOLEAN NOT NULL DEFAULT FALSE`;
  await sql`ALTER TABLE book_settings ADD COLUMN IF NOT EXISTS isbn TEXT NOT NULL DEFAULT '978-984-36-3772-7'`;
  await sql`ALTER TABLE book_settings ADD COLUMN IF NOT EXISTS payment_methods JSONB NOT NULL DEFAULT '[]'::jsonb`;
  await sql`ALTER TABLE book_settings ADD COLUMN IF NOT EXISTS cod_enabled BOOLEAN NOT NULL DEFAULT TRUE`;

  await sql`
    CREATE TABLE IF NOT EXISTS sample_pages (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      caption TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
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
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS merged_sample_pdf (
      id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
      pdf_data BYTEA NOT NULL,
      etag TEXT NOT NULL,
      page_count INTEGER NOT NULL DEFAULT 0,
      byte_length INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS sample_pdf_pages (
      id SERIAL PRIMARY KEY,
      sample_id INTEGER NOT NULL REFERENCES sample_pdfs(id) ON DELETE CASCADE,
      page_index INTEGER NOT NULL CHECK (page_index >= 1),
      width INTEGER NOT NULL DEFAULT 1080,
      height INTEGER NOT NULL DEFAULT 1528,
      webp_data BYTEA NOT NULL,
      UNIQUE (sample_id, page_index)
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_sample_pdf_pages_sample ON sample_pdf_pages (sample_id, page_index ASC)`;

  await sql`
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
    )
  `;

  await sql`ALTER TABLE publication_people ADD COLUMN IF NOT EXISTS image_data BYTEA`;
  await sql`ALTER TABLE publication_people ADD COLUMN IF NOT EXISTS image_mime_type TEXT NOT NULL DEFAULT ''`;

  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_publication_people_type_name
    ON publication_people (person_type, LOWER(full_name))
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      youtube_url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE videos ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE videos ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE videos ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE`;

  await sql`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      tracking_code TEXT NOT NULL,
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
    )
  `;

  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_code TEXT`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_number TEXT`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS district TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_zone TEXT NOT NULL DEFAULT 'outside_dhaka'`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS unit_price INTEGER NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_charge INTEGER NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS total_amount INTEGER NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS bkash_sender_number TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS bkash_trx_id TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_status TEXT NOT NULL DEFAULT 'pending'`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending'`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS total INTEGER NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_fee INTEGER NOT NULL DEFAULT 0`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS transaction_id TEXT`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS book_title TEXT`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS edition_label TEXT`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS edition_id TEXT`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS courier_name TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS courier_tracking_no TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS admin_note TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method_label TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`;
  await sql`ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_method_check`;
  if (needsLegacyOrderMigration) {
    await sql`ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_status_check`;
    await sql`ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_quantity_check`;
  }

  if (needsLegacyOrderMigration) {
    await sql`
      UPDATE orders
      SET
        tracking_code = CASE
          WHEN tracking_code ~* '^TM-[A-F0-9]{20}$' THEN UPPER(tracking_code)
          WHEN order_number ~* '^TM-[A-F0-9]{20}$' THEN UPPER(order_number)
          ELSE 'TM-' || UPPER(SUBSTRING(MD5(id::text), 1, 20))
        END,
        order_number = COALESCE(NULLIF(BTRIM(order_number), ''), tracking_code),
        district = COALESCE(district, ''),
        delivery_zone = COALESCE(NULLIF(delivery_zone, ''), 'outside_dhaka'),
        unit_price = CASE
          WHEN COALESCE(unit_price, 0) > 0 THEN unit_price
          WHEN quantity > 0 THEN GREATEST(COALESCE(total, 0) - COALESCE(delivery_fee, 0), 0) / quantity
          ELSE 0
        END,
        delivery_charge = CASE
          WHEN COALESCE(delivery_charge, 0) = 0 THEN COALESCE(delivery_fee, 0)
          ELSE delivery_charge
        END,
        total_amount = CASE
          WHEN COALESCE(total_amount, 0) = 0 THEN COALESCE(total, 0)
          ELSE total_amount
        END,
        bkash_trx_id = UPPER(COALESCE(NULLIF(BTRIM(bkash_trx_id), ''), NULLIF(BTRIM(transaction_id), ''), '')),
        payment_status = CASE
          WHEN LOWER(payment_status) IN ('paid', 'verified', 'success', 'completed') THEN 'verified'
          WHEN payment_method = 'bkash' THEN 'pending_verification'
          ELSE 'unpaid'
        END,
        order_status = CASE
          WHEN LOWER(status) IN ('pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled')
            THEN LOWER(status)
          ELSE 'pending'
        END,
        updated_at = COALESCE(updated_at, created_at, NOW())
    `;
    await sql`
      INSERT INTO testmaster_schema_migrations (migration_key)
      VALUES ('legacy_orders_v1')
      ON CONFLICT (migration_key) DO NOTHING
    `;
  }

  await sql`
    UPDATE orders
    SET
      tracking_code = COALESCE(
        NULLIF(BTRIM(tracking_code), ''),
        'TM-' || UPPER(SUBSTRING(MD5(id::text), 1, 20))
      ),
      order_number = COALESCE(NULLIF(BTRIM(order_number), ''), tracking_code),
      status = CASE WHEN order_status = 'packed' THEN 'confirmed' ELSE order_status END,
      total = CASE WHEN total = 0 THEN total_amount ELSE total END,
      delivery_fee = CASE WHEN delivery_fee = 0 THEN delivery_charge ELSE delivery_fee END
    WHERE tracking_code IS NULL
      OR BTRIM(tracking_code) = ''
      OR order_number IS NULL
      OR BTRIM(order_number) = ''
  `;
  await sql`ALTER TABLE orders ALTER COLUMN tracking_code SET NOT NULL`;
  await sql`ALTER TABLE orders ALTER COLUMN order_number SET NOT NULL`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_tracking_code ON orders (tracking_code)`;
  await sql`
    INSERT INTO testmaster_schema_migrations (migration_key)
    VALUES ('legacy_orders_v1')
    ON CONFLICT (migration_key) DO NOTHING
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS order_status_history (
      id SERIAL PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS bkash_transaction_claims (
      transaction_id TEXT PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    INSERT INTO bkash_transaction_claims (transaction_id)
    SELECT DISTINCT UPPER(BTRIM(bkash_trx_id))
    FROM orders
    WHERE payment_method = 'bkash' AND BTRIM(bkash_trx_id) <> ''
    ON CONFLICT (transaction_id) DO NOTHING
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS order_track_rate_limit (
      ip_hash TEXT PRIMARY KEY,
      window_started_at TIMESTAMPTZ NOT NULL,
      request_count INTEGER NOT NULL DEFAULT 0
    )
  `;

  // Seed default book settings if not present
  const existingSettings = await sql`SELECT id FROM book_settings WHERE id = 1`;
  if (existingSettings.length === 0) {
    const legacyCatalogRows = await sql`
      SELECT
        to_regclass('public.store_settings') IS NOT NULL AS has_store_settings,
        to_regclass('public.book_editions') IS NOT NULL AS has_book_editions
    `;
    if (
      legacyCatalogRows[0]?.has_store_settings &&
      legacyCatalogRows[0]?.has_book_editions
    ) {
      await sql`
        INSERT INTO book_settings (
          id, title, subtitle, hero_badge, author_name, author_credentials,
          research_team, publisher_name, publisher_address, edition, total_pages,
          regular_price, sale_price, delivery_inside_dhaka, delivery_outside_dhaka,
          bkash_number, bkash_account_type, bkash_instructions,
          phone_primary, phone_secondary, facebook_page_url, facebook_group_url,
          telegram_url, description, cover_image_url, stock_status
        )
        SELECT
          1,
          edition_row.title,
          edition_row.subtitle,
          COALESCE(settings.hero_badge, 'বাংলাদেশের ব্যাংক চাকরির প্রস্তুতি'),
          edition_row.author,
          COALESCE(edition_row.author_bio, ''),
          COALESCE(edition_row.research_team, ''),
          'Test Master Publication',
          '',
          edition_row.edition_label,
          edition_row.page_count,
          COALESCE(edition_row.compare_at_price, edition_row.price, settings.price),
          COALESCE(edition_row.price, settings.price),
          COALESCE(settings.delivery_fee, 0),
          COALESCE(settings.delivery_fee, 0),
          COALESCE(settings.bkash_number, ''),
          'Personal (Send Money)',
          'বিকাশে Send Money করে প্রেরক নম্বর ও TrxID দিয়ে অর্ডার নিশ্চিত করুন।',
          COALESCE(settings.contact_phone, ''),
          COALESCE(settings.alternate_phone, ''),
          '',
          '',
          '',
          COALESCE(edition_row.description, settings.description, ''),
          CASE
            WHEN edition_row.cover_data LIKE 'data:%' THEN edition_row.cover_data
            WHEN edition_row.cover_data IS NOT NULL AND edition_row.cover_content_type IS NOT NULL
              THEN 'data:' || edition_row.cover_content_type || ';base64,' || edition_row.cover_data
            ELSE '/samples/cover-title.jpg'
          END,
          CASE WHEN edition_row.is_active THEN 'in_stock' ELSE 'out_of_stock' END
        FROM store_settings AS settings
        CROSS JOIN LATERAL (
          SELECT *
          FROM book_editions
          WHERE is_active = TRUE
          ORDER BY created_at DESC
          LIMIT 1
        ) AS edition_row
        WHERE NOT EXISTS (SELECT 1 FROM book_settings WHERE id = 1)
        LIMIT 1
        ON CONFLICT (id) DO NOTHING
      `;
    }

    const migratedSettings = await sql`SELECT id FROM book_settings WHERE id = 1`;
    if (migratedSettings.length === 0) {
    await sql`
      INSERT INTO book_settings (
        id, title, subtitle, hero_badge, author_name, author_credentials,
        research_team, publisher_name, publisher_address, edition, total_pages,
        regular_price, sale_price, delivery_inside_dhaka, delivery_outside_dhaka,
        bkash_number, bkash_account_type, bkash_instructions,
        phone_primary, phone_secondary, facebook_page_url, facebook_group_url,
        telegram_url, description, cover_image_url, stock_status
      ) VALUES (
        1,
        'Bank Analytical Skills',
        'ব্যাংক নিয়োগ, আইবিএ, বিআইবিএম ও প্রতিযোগিতামূলক পরীক্ষার অ্যানালিটিক্যাল দক্ষতা অর্জনের পূর্ণাঙ্গ মৌলিক বই',
        '১ম সংস্করণ: জানুয়ারি ২০২৭ • ৫৭৬ পৃষ্ঠা',
        'Mohammad Arifur Rahman',
        'Outstanding Score Holder in GRE (Total 1470) • Executive MBA (IBA, DU) • Master of Development Studies (DU) • B.Sc. (Hon''s) in Mathematics (KU)',
        'Mohammad Mahfujur Rahman • S M Sanaul Kafi • Ekramul Haque • Niyaz M Adnan • Sariful Islam',
        'Test Master',
        '14 Atish Dipankar Road, Dhaka-1214',
        '1st Edition: January, 2027',
        576,
        800,
        680,
        60,
        120,
        '01312720073',
        'Personal (Send Money)',
        'উপরের বিকাশ পার্সোনাল নম্বরে মোট টাকা Send Money করুন। এরপর যে নম্বর থেকে টাকা পাঠিয়েছেন সেটি এবং বিকাশ TrxID নিচের ঘরে লিখে অর্ডার নিশ্চিত করুন।',
        '01312-720073',
        '02222201163',
        'https://facebook.com',
        'https://facebook.com',
        'https://t.me',
        'বাংলাদেশ ব্যাংকসহ সরকারি, বেসরকারি ও ইসলামি ব্যাংকের বিগত ২৫ বছরের প্রশ্ন বিশ্লেষণ এবং GRE, GMAT, IBA ও BIBM-এর সিলেবাস অনুসরণ করে রচিত। অ্যানালিটিক্যাল পাজল, গ্রিড পাজল, ডেটা সাফিশিয়েন্সি, ক্রিটিক্যাল রিজনিং, ডেটা অ্যানালাইসিস ও মেন্টাল অ্যাবিলিটির বেসিক থেকে অ্যাডভান্সড সমাধান কৌশল সহজ বাংলা ব্যাখ্যাসহ সাজানো হয়েছে।',
        '/samples/cover-title.jpg',
        'in_stock'
      )
      ON CONFLICT (id) DO NOTHING
    `;
    }
  }

  await sql`
    INSERT INTO publication_people (person_type, full_name, role, bio, sort_order)
    SELECT 'author', author_name, 'লেখক', author_credentials, 1
    FROM book_settings
    WHERE id = 1
      AND NOT EXISTS (
        SELECT 1 FROM publication_people WHERE person_type = 'author'
      )
    ON CONFLICT DO NOTHING
  `;

  await sql`
    INSERT INTO publication_people (person_type, full_name, role, sort_order)
    SELECT 'researcher', BTRIM(member), 'গবেষণা পর্ষদের সদস্য', ordinal::integer
    FROM book_settings
    CROSS JOIN LATERAL UNNEST(
      REGEXP_SPLIT_TO_ARRAY(REPLACE(research_team, '•', CHR(10)), CHR(10) || '+')
    )
      WITH ORDINALITY AS team(member, ordinal)
    WHERE id = 1
      AND BTRIM(member) <> ''
      AND NOT EXISTS (
        SELECT 1 FROM publication_people WHERE person_type = 'researcher'
      )
    ON CONFLICT DO NOTHING
  `;

  await sql`CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders (order_status, created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders (phone)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_order_history_order_id ON order_status_history (order_id, created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_sample_pdfs_active_sort ON sample_pdfs (is_active, sort_order ASC, id ASC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_videos_active_sort ON videos (is_active, sort_order ASC, id ASC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_people_active_sort ON publication_people (is_active, person_type ASC, sort_order ASC, id ASC)`;

  await sql`
    INSERT INTO testmaster_schema_migrations (migration_key)
    VALUES (${CURRENT_SCHEMA_MIGRATION})
    ON CONFLICT (migration_key) DO NOTHING
  `;

  schemaReady = true;
}

function resolveCoverImageUrl(rawUrl: string | undefined | null): string {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return DEFAULT_COVER_IMAGE;
  if (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !trimmed.startsWith("/api/")
  ) {
    const cleanRelative = trimmed.split("?")[0].replace(/^\/+/, "");
    const diskPath = path.join(process.cwd(), "public", cleanRelative);
    if (!fs.existsSync(diskPath)) {
      return DEFAULT_COVER_IMAGE;
    }
  }
  return trimmed;
}

async function queryPublicBookSnapshot(): Promise<{
  settings: BookSettings;
  samples: SamplePdf[];
  samplePages: SamplePageImage[];
  videos: VideoItem[];
  people: PublicationPerson[];
} | null> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      (SELECT row_to_json(s) FROM (SELECT * FROM book_settings WHERE id = 1) s) AS settings,
      COALESCE(
        (
          SELECT json_agg(row_to_json(sp) ORDER BY sp.sort_order ASC, sp.id ASC)
          FROM (
            SELECT id, title, caption, filename, page_count, sort_order, is_active, created_at
            FROM sample_pdfs
            WHERE is_active = true
          ) sp
        ),
        '[]'::json
      ) AS samples,
      COALESCE(
        (
          SELECT json_agg(
            json_build_object(
              'id', pg.id,
              'sample_id', pg.sample_id,
              'page_index', pg.page_index,
              'width', pg.width,
              'height', pg.height
            )
            ORDER BY pg.sort_order ASC, pg.sample_id ASC, pg.page_index ASC
          )
          FROM (
            SELECT p.id, p.sample_id, p.page_index, p.width, p.height, s.sort_order
            FROM sample_pdf_pages p
            JOIN sample_pdfs s ON s.id = p.sample_id
            WHERE s.is_active = true
          ) pg
        ),
        '[]'::json
      ) AS sample_pages,
      COALESCE(
        (
          SELECT json_agg(row_to_json(v) ORDER BY v.sort_order ASC, v.id ASC)
          FROM (
            SELECT *
            FROM videos
            WHERE is_active = true
          ) v
        ),
        '[]'::json
      ) AS videos,
      COALESCE(
        (
          SELECT json_agg(row_to_json(p) ORDER BY p.person_type ASC, p.sort_order ASC, p.id ASC)
          FROM (
            SELECT
              id,
              person_type,
              full_name,
              role,
              bio,
              CASE
                WHEN image_data IS NOT NULL
                  THEN '/api/public/people/' || id::text || '/image?v=' || SUBSTR(MD5(image_data), 1, 10)
                ELSE image_url
              END AS image_url,
              sort_order,
              is_active,
              created_at
            FROM publication_people
            WHERE is_active = true
          ) p
        ),
        '[]'::json
      ) AS people
  `;

  const row = rows[0];
  if (!row?.settings) {
    return null;
  }

  const rawSettings = row.settings as BookSettings;
  const settings: BookSettings = {
    ...rawSettings,
    isbn: (rawSettings.isbn || "").trim() || DEFAULT_ISBN,
    cod_enabled: rawSettings.cod_enabled !== false,
    payment_methods: normalizePaymentMethods(
      rawSettings.payment_methods,
      rawSettings
    ),
    cover_image_url: resolveCoverImageUrl(rawSettings.cover_image_url),
  };

  return {
    settings,
    samples: (row.samples || []) as SamplePdf[],
    samplePages: (row.sample_pages || []) as SamplePageImage[],
    videos: (row.videos || []) as VideoItem[],
    people: (row.people || []) as PublicationPerson[],
  };
}

async function fetchPublicBookDataFromDb(): Promise<{
  settings: BookSettings;
  samples: SamplePdf[];
  samplePages: SamplePageImage[];
  videos: VideoItem[];
  people: PublicationPerson[];
}> {
  try {
    const snapshot = await queryPublicBookSnapshot();
    if (snapshot) return snapshot;
  } catch {
    // Tables may not exist on first boot; fall through to ensureSchema().
  }

  await ensureSchema();
  const snapshot = await queryPublicBookSnapshot();
  if (!snapshot) {
    throw new Error("Book settings could not be initialized.");
  }
  return snapshot;
}

const getCachedPublicBookData = unstable_cache(
  async () => fetchPublicBookDataFromDb(),
  ["public-book-data-v3"],
  {
    tags: [PUBLIC_BOOK_CACHE_TAG],
    revalidate: 300,
  }
);

export const getPublicBookData = cache(async () => {
  return getCachedPublicBookData();
});

export function revalidatePublicBookData(): void {
  revalidateTag(PUBLIC_BOOK_CACHE_TAG, { expire: 0 });
  revalidatePath("/", "layout");
}
