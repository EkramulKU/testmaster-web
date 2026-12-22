import { createHmac } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionSecret } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";
import { normalizePhone } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await ensureSchema();
    const sql = getSql();
    const code = (req.nextUrl.searchParams.get("code") || "")
      .trim()
      .toUpperCase();
    const phone = normalizePhone(req.nextUrl.searchParams.get("phone") || "");

    if (!code || !phone) {
      return NextResponse.json(
        { error: "ট্র্যাকিং কোড এবং অর্ডারের মোবাইল নম্বর—দুটিই দিন।" },
        { status: 400 }
      );
    }
    if (!/^TM-[A-F0-9]{20}$/.test(code)) {
      return NextResponse.json(
        { error: "সঠিক ট্র্যাকিং কোড লিখুন।" },
        { status: 400 }
      );
    }

    const clientIp =
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";
    const ipHash = createHmac("sha256", getAdminSessionSecret())
      .update(clientIp)
      .digest("hex");
    const limitRows = await sql`
      INSERT INTO order_track_rate_limit (ip_hash, window_started_at, request_count)
      VALUES (${ipHash}, NOW(), 1)
      ON CONFLICT (ip_hash) DO UPDATE
      SET
        request_count = CASE
          WHEN order_track_rate_limit.window_started_at < NOW() - INTERVAL '1 minute' THEN 1
          ELSE order_track_rate_limit.request_count + 1
        END,
        window_started_at = CASE
          WHEN order_track_rate_limit.window_started_at < NOW() - INTERVAL '1 minute' THEN NOW()
          ELSE order_track_rate_limit.window_started_at
        END
      RETURNING request_count
    `;
    if (Number(limitRows[0]?.request_count) > 10) {
      return NextResponse.json(
        { error: "অনেকবার চেষ্টা করা হয়েছে। এক মিনিট পরে আবার চেষ্টা করুন।" },
        { status: 429 }
      );
    }

    const orderRows = await sql`
      SELECT
        id, tracking_code, customer_name, district, delivery_zone,
        quantity, unit_price, delivery_charge, total_amount,
        payment_method, payment_status, order_status,
        courier_name, courier_tracking_no, admin_note,
        created_at, updated_at
      FROM orders
      WHERE UPPER(tracking_code) = ${code} AND phone = ${phone}
      LIMIT 1
    `;

    if (orderRows.length === 0) {
      return NextResponse.json(
        { error: "এই তথ্যে কোনো অর্ডার খুঁজে পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    const order = orderRows[0];
    const history = await sql`
      SELECT id, order_id, status, note, created_at
      FROM order_status_history
      WHERE order_id = ${order.id}
      ORDER BY created_at DESC
    `;

    return NextResponse.json({ order, history });
  } catch (err) {
    console.error("GET /api/orders/track error:", err);
    return NextResponse.json(
      { error: "অর্ডার ট্র্যাক করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
