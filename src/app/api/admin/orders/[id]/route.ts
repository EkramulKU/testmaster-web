import { NextRequest, NextResponse } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";
import { ORDER_STATUS_META } from "@/lib/utils";
import type { OrderStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_ORDER_STATUSES = new Set([
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
]);

const VALID_PAYMENT_STATUSES = new Set([
  "unpaid",
  "pending_verification",
  "verified",
]);

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const actor = await getAdminActor();
  if (!actor) {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
  }
  if (!actor.canManageOrders) {
    return NextResponse.json({ error: "অর্ডার আপডেটের অনুমতি নেই।" }, { status: 403 });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const { id } = await params;
    const orderId = id.trim();
    if (!orderId || orderId.length > 200) {
      return NextResponse.json({ error: "অবৈধ অর্ডার আইডি।" }, { status: 400 });
    }

    const body = await req.json();
    const existingRows = await sql`SELECT * FROM orders WHERE id = ${orderId}`;
    if (existingRows.length === 0) {
      return NextResponse.json({ error: "অর্ডার পাওয়া যায়নি।" }, { status: 404 });
    }
    const prev = existingRows[0];

    const orderStatus = VALID_ORDER_STATUSES.has(body.order_status)
      ? (body.order_status as OrderStatus)
      : (prev.order_status as OrderStatus);
    const paymentStatus = VALID_PAYMENT_STATUSES.has(body.payment_status)
      ? body.payment_status
      : prev.payment_status;
    const courierName =
      body.courier_name !== undefined
        ? String(body.courier_name).trim()
        : prev.courier_name;
    const courierTrackingNo =
      body.courier_tracking_no !== undefined
        ? String(body.courier_tracking_no).trim()
        : prev.courier_tracking_no;
    const adminNote =
      body.admin_note !== undefined
        ? String(body.admin_note).trim()
        : prev.admin_note;

    const statusChanged = orderStatus !== prev.order_status;
    const paymentChanged = paymentStatus !== prev.payment_status;
    const courierChanged =
      courierTrackingNo && courierTrackingNo !== prev.courier_tracking_no;

    const notes: string[] = [];
    const timelineNote = String(body.timeline_note || "").trim();
    if (timelineNote) {
      notes.push(timelineNote);
    } else {
      if (statusChanged) {
        notes.push(
          `অর্ডারের অবস্থা পরিবর্তন করা হয়েছে: ${ORDER_STATUS_META[orderStatus].label}`
        );
      }
      if (paymentChanged && paymentStatus === "verified") {
        notes.push("পেমেন্ট সফলভাবে যাচাই করা হয়েছে।");
      }
      if (courierChanged) {
        notes.push(
          `কুরিয়ার: ${courierName || "কুরিয়ার"} • ট্র্যাকিং নং: ${courierTrackingNo}`
        );
      }
    }

    const updated = await sql`
      WITH changed_order AS (
        UPDATE orders
        SET
          order_status = ${orderStatus},
          status = ${orderStatus === "packed" ? "confirmed" : orderStatus},
          payment_status = ${paymentStatus},
          courier_name = ${courierName},
          courier_tracking_no = ${courierTrackingNo},
          admin_note = ${adminNote},
          updated_at = NOW()
        WHERE id = ${orderId}
        RETURNING *
      ),
      history_entry AS (
        INSERT INTO order_status_history (order_id, status, note)
        SELECT id, ${orderStatus}, ${notes.join(" | ")}
        FROM changed_order
        WHERE ${notes.length > 0}
        RETURNING order_id
      ),
      activity_entry AS (
        INSERT INTO admin_activity (
          actor_id, actor_username, actor_role, action, entity_type, entity_id, details
        )
        SELECT
          ${actor.id}, ${actor.username}, ${actor.role}, 'order_updated',
          'order', changed_order.id,
          jsonb_build_object(
            'tracking_code', changed_order.tracking_code,
            'before', jsonb_build_object(
              'order_status', CAST(${prev.order_status} AS TEXT),
              'payment_status', CAST(${prev.payment_status} AS TEXT),
              'courier_name', CAST(${prev.courier_name} AS TEXT),
              'courier_tracking_no', CAST(${prev.courier_tracking_no} AS TEXT),
              'admin_note', CAST(${prev.admin_note} AS TEXT)
            ),
            'after', jsonb_build_object(
              'order_status', changed_order.order_status,
              'payment_status', changed_order.payment_status,
              'courier_name', changed_order.courier_name,
              'courier_tracking_no', changed_order.courier_tracking_no,
              'admin_note', changed_order.admin_note,
              'timeline_note', CAST(${timelineNote} AS TEXT)
            )
          )
        FROM changed_order
        RETURNING id
      )
      SELECT * FROM changed_order
    `;

    return NextResponse.json({ order: updated[0] });
  } catch (err) {
    console.error("PATCH /api/admin/orders/[id] error:", err);
    return NextResponse.json(
      { error: "অর্ডার আপডেট করতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const actor = await getAdminActor();
  if (!actor || actor.role !== "superadmin") {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const { id } = await params;
    const orderId = id.trim();
    if (!orderId || orderId.length > 200) {
      return NextResponse.json({ error: "অবৈধ অর্ডার আইডি।" }, { status: 400 });
    }

    await sql`DELETE FROM orders WHERE id = ${orderId}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/orders/[id] error:", err);
    return NextResponse.json(
      { error: "অর্ডার মুছতে সমস্যা হয়েছে।" },
      { status: 500 }
    );
  }
}
