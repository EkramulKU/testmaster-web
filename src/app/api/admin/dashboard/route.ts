import { NextRequest, NextResponse } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";
import { DEFAULT_ISBN, normalizePaymentMethods } from "@/lib/utils";
import type { BookSettings } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const actor = await getAdminActor();
  if (!actor) {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const requestedPage = Number(req.nextUrl.searchParams.get("page") || 1);
    const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const search = (req.nextUrl.searchParams.get("search") || "").trim();
    const requestedStatus = req.nextUrl.searchParams.get("status") || "all";
    const allowedStatuses = new Set([
      "all",
      "pending",
      "confirmed",
      "packed",
      "shipped",
      "delivered",
      "cancelled",
    ]);
    const status = allowedStatuses.has(requestedStatus) ? requestedStatus : "all";
    const pageSize = 50;
    const offset = (page - 1) * pageSize;
    const searchPattern = `%${search}%`;

    const [
      settingsRows,
      orders,
      countRows,
      statsRows,
      samples,
      videos,
      people,
    ] = await Promise.all([
      actor.role === "superadmin"
        ? sql`SELECT * FROM book_settings WHERE id = 1`
        : Promise.resolve([]),
      sql`
        SELECT * FROM orders
        WHERE (${status} = 'all' OR order_status = ${status})
          AND (
            ${search} = ''
            OR tracking_code ILIKE ${searchPattern}
            OR customer_name ILIKE ${searchPattern}
            OR phone ILIKE ${searchPattern}
            OR bkash_trx_id ILIKE ${searchPattern}
          )
        ORDER BY created_at DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `,
      sql`
        SELECT COUNT(*)::int AS count FROM orders
        WHERE (${status} = 'all' OR order_status = ${status})
          AND (
            ${search} = ''
            OR tracking_code ILIKE ${searchPattern}
            OR customer_name ILIKE ${searchPattern}
            OR phone ILIKE ${searchPattern}
            OR bkash_trx_id ILIKE ${searchPattern}
          )
      `,
      sql`
        SELECT
          COUNT(*)::int AS total_orders,
          COUNT(*) FILTER (WHERE order_status = 'pending')::int AS pending_orders,
          COUNT(*) FILTER (WHERE order_status IN ('confirmed', 'packed'))::int AS confirmed_or_packing,
          COUNT(*) FILTER (WHERE order_status = 'shipped')::int AS shipped_orders,
          COUNT(*) FILTER (WHERE order_status = 'delivered')::int AS delivered_orders,
          COUNT(*) FILTER (WHERE payment_status = 'pending_verification')::int AS bkash_pending_verify,
          COALESCE(SUM(total_amount) FILTER (WHERE order_status <> 'cancelled'), 0) AS total_revenue,
          COALESCE(SUM(quantity) FILTER (WHERE order_status <> 'cancelled'), 0)::int AS total_books_sold
        FROM orders
      `,
      actor.role === "superadmin" || actor.canAddSamples
        ? sql`SELECT id, title, caption, filename, page_count, sort_order, is_active, created_at FROM sample_pdfs ORDER BY sort_order ASC, id ASC`
        : Promise.resolve([]),
      actor.role === "superadmin" || actor.canAddVideos
        ? sql`SELECT * FROM videos ORDER BY sort_order ASC, id ASC`
        : Promise.resolve([]),
      actor.role === "superadmin"
        ? sql`
        SELECT id, person_type, full_name, role, bio,
          CASE WHEN image_data IS NOT NULL THEN '/api/public/people/' || id::text || '/image'
            ELSE image_url END AS image_url,
          sort_order, is_active, created_at
        FROM publication_people
        ORDER BY person_type ASC, sort_order ASC, id ASC
      `
        : Promise.resolve([]),
    ]);

    const aggregates = statsRows[0];
    const stats = {
      totalOrders: Number(aggregates.total_orders),
      pendingOrders: Number(aggregates.pending_orders),
      confirmedOrPacking: Number(aggregates.confirmed_or_packing),
      shippedOrders: Number(aggregates.shipped_orders),
      deliveredOrders: Number(aggregates.delivered_orders),
      bkashPendingVerify: Number(aggregates.bkash_pending_verify),
      totalRevenueNonCancelled: Number(aggregates.total_revenue),
      totalBooksSold: Number(aggregates.total_books_sold),
    };

    const rawSettings = settingsRows[0] as BookSettings | undefined;
    const normalizedSettings = rawSettings
      ? {
          ...rawSettings,
          isbn: (rawSettings.isbn || "").trim() || DEFAULT_ISBN,
          cod_enabled: rawSettings.cod_enabled !== false,
          payment_methods: normalizePaymentMethods(
            rawSettings.payment_methods,
            rawSettings
          ),
        }
      : undefined;

    return NextResponse.json({
      actor,
      stats,
      settings: normalizedSettings,
      orders,
      ordersTotal: Number(countRows[0]?.count || 0),
      samples,
      videos,
      people,
    });
  } catch (err) {
    console.error("GET /api/admin/dashboard error:", err);
    return NextResponse.json(
      { error: "ড্যাশবোর্ডের তথ্য লোড করা যায়নি।" },
      { status: 500 }
    );
  }
}
