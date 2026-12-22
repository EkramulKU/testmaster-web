import { NextRequest, NextResponse } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const actor = await getAdminActor();
  if (!actor || actor.role !== "superadmin") {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 403 });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const requestedPage = Number(req.nextUrl.searchParams.get("page") || 1);
    const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const pageSize = 50;
    const offset = (page - 1) * pageSize;
    const [events, counts] = await Promise.all([
      sql`
        SELECT id, actor_id, actor_username, actor_role, action, entity_type,
          entity_id, details, created_at
        FROM admin_activity
        WHERE actor_role = 'subadmin'
        ORDER BY created_at DESC, id DESC
        LIMIT ${pageSize} OFFSET ${offset}
      `,
      sql`SELECT COUNT(*)::int AS count FROM admin_activity WHERE actor_role = 'subadmin'`,
    ]);
    return NextResponse.json({
      events,
      total: Number(counts[0]?.count || 0),
      page,
      pageSize,
    });
  } catch (error) {
    console.error("GET /api/admin/activity error:", error);
    return NextResponse.json(
      { error: "অ্যাক্টিভিটি লগ লোড করা যায়নি।" },
      { status: 500 }
    );
  }
}
