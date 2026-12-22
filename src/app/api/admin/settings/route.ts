import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PUT(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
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
        total_pages = ${Math.max(1, Number(b.total_pages) || 576)},
        regular_price = ${Math.max(0, Number(b.regular_price) || 800)},
        sale_price = ${Math.max(0, Number(b.sale_price) || 680)},
        delivery_inside_dhaka = ${Math.max(0, Number(b.delivery_inside_dhaka) || 60)},
        delivery_outside_dhaka = ${Math.max(0, Number(b.delivery_outside_dhaka) || 120)},
        bkash_number = ${String(b.bkash_number || "").trim()},
        bkash_account_type = ${String(b.bkash_account_type || "Personal (Send Money)").trim()},
        bkash_instructions = ${String(b.bkash_instructions || "").trim()},
        phone_primary = ${String(b.phone_primary || "").trim()},
        phone_secondary = ${String(b.phone_secondary || "").trim()},
        facebook_page_url = ${String(b.facebook_page_url || "").trim()},
        facebook_group_url = ${String(b.facebook_group_url || "").trim()},
        telegram_url = ${String(b.telegram_url || "").trim()},
        description = ${String(b.description || "").trim()},
        cover_image_url = ${String(b.cover_image_url || "/samples/cover-title.jpg").trim()},
        stock_status = ${stockStatus},
        updated_at = NOW()
      WHERE id = 1
      RETURNING *
    `;

    return NextResponse.json({ settings: updated[0] });
  } catch (err) {
    console.error("PUT /api/admin/settings error:", err);
    return NextResponse.json(
      { error: "সেটিংস সংরক্ষণ করা যায়নি।" },
      { status: 500 }
    );
  }
}
