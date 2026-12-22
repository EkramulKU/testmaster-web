import { NextRequest, NextResponse } from "next/server";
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

    if (!code && !phone) {
      return NextResponse.json(
        { error: "ট্র্যাকিং কোড অথবা মোবাইল নম্বর দিন।" },
        { status: 400 }
      );
    }

    let orderRows;
    if (code) {
      orderRows = await sql`
        SELECT
          id, tracking_code, customer_name, district, delivery_zone,
          quantity, unit_price, delivery_charge, total_amount,
          payment_method, payment_status, order_status,
          courier_name, courier_tracking_no, admin_note,
          created_at, updated_at
        FROM orders
        WHERE UPPER(tracking_code) = ${code}
        LIMIT 1
      `;
    } else {
      orderRows = await sql`
        SELECT
          id, tracking_code, customer_name, district, delivery_zone,
          quantity, unit_price, delivery_charge, total_amount,
          payment_method, payment_status, order_status,
          courier_name, courier_tracking_no, admin_note,
          created_at, updated_at
        FROM orders
        WHERE phone = ${phone}
        ORDER BY created_at DESC
        LIMIT 1
      `;
    }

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
