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
        o.id, o.tracking_code, o.customer_name, o.district, o.delivery_zone,
        o.quantity, o.unit_price, o.delivery_charge, o.total_amount,
        o.payment_method, o.payment_method_label, o.payment_status, o.order_status,
        o.courier_name, o.courier_tracking_no, o.admin_note,
        o.created_at, o.updated_at,
        COALESCE(
          (
            SELECT json_agg(row_to_json(h) ORDER BY h.created_at DESC)
            FROM (
              SELECT id, order_id, status, note, created_at
              FROM order_status_history
              WHERE order_id = o.id
            ) h
          ),
          '[]'::json
        ) AS history
      FROM orders o
      WHERE o.tracking_code = ${code} AND o.phone = ${phone}
      LIMIT 1
    `;

    if (orderRows.length === 0) {
      return NextResponse.json(
        { error: "এই তথ্যে কোনো অর্ডার খুঁজে পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    const { history, ...order } = orderRows[0];

    return NextResponse.json({ order, history });
  } catch (err) {
    console.error("GET /api/orders/track error:", err);
    return NextResponse.json(
      { error: "অর্ডার ট্র্যাক করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
