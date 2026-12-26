import { NextRequest, NextResponse } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { ensureSchema, getSql, revalidatePublicBookData } from "@/lib/db";
import { DEFAULT_ISBN, normalizePaymentMethods } from "@/lib/utils";
import type { BookSettings } from "@/lib/types";

export const dynamic = "force-dynamic";

function nonNegativeInteger(value: unknown, fallback: number): number {
  if (value === "" || value === null || value === undefined) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : fallback;
}

export async function PUT(req: NextRequest) {
  const actor = await getAdminActor();
  if (!actor || actor.role !== "superadmin") {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const b = await req.json();

    const stockStatus =
      b.stock_status === "pre_order" || b.stock_status === "out_of_stock"
        ? b.stock_status
        : "in_stock";

    const normalizedMethods = normalizePaymentMethods(b.payment_methods, {
      bkash_number: String(b.bkash_number || "").trim(),
      bkash_account_type: String(
        b.bkash_account_type || "Personal (Send Money)"
      ).trim(),
      bkash_instructions: String(b.bkash_instructions || "").trim(),
    });
    const bkashMethod = normalizedMethods.find((m) => m.id === "bkash");
    const syncedBkashNumber = bkashMethod
      ? bkashMethod.account_number
      : String(b.bkash_number || "").trim();
    const syncedBkashType = bkashMethod
      ? bkashMethod.account_type
      : String(b.bkash_account_type || "Personal (Send Money)").trim();
    const syncedBkashInstructions = bkashMethod
      ? bkashMethod.instructions
      : String(b.bkash_instructions || "").trim();
    const codEnabled = b.cod_enabled !== false;

    const updated = await sql`
      UPDATE book_settings
      SET
        title = ${String(b.title || "Bank Analytical Skills").trim()},
        subtitle = ${String(b.subtitle || "").trim()},
        hero_badge = ${String(b.hero_badge || "").trim()},
        author_name = ${String(b.author_name || "").trim()},
        author_credentials = ${String(b.author_credentials || "").trim()},
        research_team = ${String(b.research_team || "").trim()},
        publisher_name = ${String(b.publisher_name || "Test Master").trim()},
        publisher_address = ${String(b.publisher_address || "").trim()},
        edition = ${String(b.edition || "").trim()},
        isbn = ${String(b.isbn || DEFAULT_ISBN).trim() || DEFAULT_ISBN},
        total_pages = ${Math.max(1, nonNegativeInteger(b.total_pages, 576))},
        regular_price = ${nonNegativeInteger(b.regular_price, 800)},
        sale_price = ${nonNegativeInteger(b.sale_price, 680)},
        delivery_inside_dhaka = ${nonNegativeInteger(b.delivery_inside_dhaka, 60)},
        delivery_outside_dhaka = ${nonNegativeInteger(b.delivery_outside_dhaka, 120)},
        bkash_number = ${syncedBkashNumber},
        bkash_account_type = ${syncedBkashType},
        bkash_instructions = ${syncedBkashInstructions},
        payment_methods = ${JSON.stringify(normalizedMethods)}::jsonb,
        cod_enabled = ${codEnabled},
        phone_primary = ${String(b.phone_primary || "").trim()},
        phone_secondary = ${String(b.phone_secondary || "").trim()},
        facebook_page_url = ${String(b.facebook_page_url || "").trim()},
        facebook_group_url = ${String(b.facebook_group_url || "").trim()},
        telegram_url = ${String(b.telegram_url || "").trim()},
        description = ${String(b.description || "").trim()},
        cover_image_url = ${String(b.cover_image_url || "/samples/cover-title1.jpg").trim()},
        stock_status = ${stockStatus},
        sample_pdf_download_enabled = ${b.sample_pdf_download_enabled === true},
        updated_at = NOW()
      WHERE id = 1
      RETURNING *
    `;

    revalidatePublicBookData();
    const row = updated[0] as BookSettings;
    return NextResponse.json({
      settings: {
        ...row,
        isbn: (row.isbn || "").trim() || DEFAULT_ISBN,
        cod_enabled: row.cod_enabled !== false,
        payment_methods: normalizePaymentMethods(row.payment_methods, row),
      },
    });
  } catch (err) {
    console.error("PUT /api/admin/settings error:", err);
    return NextResponse.json(
      { error: "সেটিংস সংরক্ষণ করা যায়নি।" },
      { status: 500 }
    );
  }
}
