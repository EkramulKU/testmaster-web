import { neon } from "@neondatabase/serverless";
import type { BookSettings, SamplePage, VideoItem } from "./types";

let schemaReady = false;

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL এনভায়রনমেন্ট ভেরিয়েবল সেট করা হয়নি। Neon ডেটাবেসের কানেকশন স্ট্রিং যোগ করুন।"
    );
  }
  return neon(url);
}

export async function ensureSchema(): Promise<void> {
  if (schemaReady) return;
  const sql = getSql();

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
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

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
    CREATE TABLE IF NOT EXISTS videos (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      youtube_url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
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
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS order_status_history (
      id SERIAL PRIMARY KEY,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  // Seed default book settings if not present
  const existingSettings = await sql`SELECT id FROM book_settings WHERE id = 1`;
  if (existingSettings.length === 0) {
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
    `;
  }

  // Seed default sample pages from the actual book PDF if empty
  const existingSamples = await sql`SELECT COUNT(*)::int AS count FROM sample_pages`;
  if ((existingSamples[0]?.count ?? 0) === 0) {
    await sql`
      INSERT INTO sample_pages (title, caption, image_url, sort_order, is_active) VALUES
      ('বইয়ের শিরোনাম পৃষ্ঠা', 'Bank Analytical Skills — লেখক ও গবেষণা পর্ষদ পরিচিতি', '/samples/cover-title.jpg', 1, true),
      ('সূচিপত্র (অংশ ১)', 'Analytical Skill ভূমিকা, Part 1: Analytical Puzzle, Part 2: Grid Puzzle ও Part 3: Data Sufficiency', '/samples/contents-1.jpg', 2, true),
      ('সূচিপত্র (অংশ ২)', 'Part 4: Critical Reasoning, Part 5: Data Analysis, Part 6: Mental Ability ও Part 7: Recent Q Pattern', '/samples/contents-2.jpg', 3, true),
      ('লেখকের কথা', 'প্রিয় শিক্ষার্থীবৃন্দ — অ্যানালিটিক্যাল প্রস্তুতি যেভাবে শুরু করবেন', '/samples/preface.jpg', 4, true),
      ('Analytical Skill কী?', 'ব্লুমস ট্যাক্সোনমি ও উচ্চতর চিন্তন দক্ষতার (HOTS) সহজ বিশ্লেষণ', '/samples/sample-bloom.jpg', 5, true),
      ('নমুনা পাজল অধ্যায়', 'বাংলা একাডেমি বইমেলা উদাহরণের মাধ্যমে Analytical Puzzle De-Construction', '/samples/sample-puzzle.jpg', 6, true)
    `;
  }

  schemaReady = true;
}

export async function getPublicBookData(): Promise<{
  settings: BookSettings;
  samples: SamplePage[];
  videos: VideoItem[];
}> {
  await ensureSchema();
  const sql = getSql();
  const [settingsRows, sampleRows, videoRows] = await Promise.all([
    sql`SELECT * FROM book_settings WHERE id = 1`,
    sql`SELECT * FROM sample_pages WHERE is_active = true ORDER BY sort_order ASC, id ASC`,
    sql`SELECT * FROM videos WHERE is_active = true ORDER BY sort_order ASC, id ASC`,
  ]);

  return {
    settings: settingsRows[0] as BookSettings,
    samples: sampleRows as SamplePage[],
    videos: videoRows as VideoItem[],
  };
}
