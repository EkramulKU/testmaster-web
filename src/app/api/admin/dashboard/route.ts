import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const sql = getSql();

    const [settingsRows, orders, samples, videos] = await Promise.all([
      sql`SELECT * FROM book_settings WHERE id = 1`,
      sql`SELECT * FROM orders ORDER BY created_at DESC LIMIT 500`,
      sql`SELECT * FROM sample_pages ORDER BY sort_order ASC, id ASC`,
      sql`SELECT * FROM videos ORDER BY sort_order ASC, id ASC`,
    ]);

    const stats = {
      totalOrders: orders.length,
      pendingOrders: orders.filter((o) => o.order_status === "pending").length,
      confirmedOrPacking: orders.filter(
        (o) => o.order_status === "confirmed" || o.order_status === "packed"
      ).length,
      shippedOrders: orders.filter((o) => o.order_status === "shipped").length,
      deliveredOrders: orders.filter((o) => o.order_status === "delivered").length,
      bkashPendingVerify: orders.filter(
        (o) => o.payment_status === "pending_verification"
      ).length,
      totalRevenueNonCancelled: orders
        .filter((o) => o.order_status !== "cancelled")
        .reduce((acc, o) => acc + Number(o.total_amount || 0), 0),
      totalBooksSold: orders
        .filter((o) => o.order_status !== "cancelled")
        .reduce((acc, o) => acc + Number(o.quantity || 0), 0),
    };

    return NextResponse.json({
      stats,
      settings: settingsRows[0],
      orders,
      samples,
      videos,
    });
  } catch (err) {
    console.error("GET /api/admin/dashboard error:", err);
    return NextResponse.json(
      { error: "ড্যাশবোর্ডের তথ্য লোড করা যায়নি।" },
      { status: 500 }
    );
  }
}
