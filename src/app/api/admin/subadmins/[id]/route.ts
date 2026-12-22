import { NextRequest, NextResponse } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const actor = await getAdminActor();
  if (!actor || actor.role !== "superadmin") {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await req.json();
    if (typeof body.can_add_videos !== "boolean" || typeof body.can_add_samples !== "boolean") {
      return NextResponse.json({ error: "অনুমতি নির্বাচন সঠিক নয়।" }, { status: 400 });
    }

    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      WITH updated AS (
        UPDATE admin_users
        SET
          can_add_videos = ${body.can_add_videos},
          can_add_samples = ${body.can_add_samples},
          updated_at = NOW()
        WHERE id = ${id} AND is_active = TRUE
        RETURNING id, username, can_add_videos, can_add_samples, is_active, created_at
      ),
      logged AS (
        INSERT INTO admin_activity (
          actor_id, actor_username, actor_role, action, entity_type, entity_id, details
        )
        SELECT
          ${actor.id}, ${actor.username}, ${actor.role}, 'permissions_updated',
          'subadmin', updated.id,
          jsonb_build_object(
            'username', updated.username,
            'can_add_videos', updated.can_add_videos,
            'can_add_samples', updated.can_add_samples
          )
        FROM updated
        RETURNING id
      )
      SELECT * FROM updated
    `;
    if (!rows[0]) {
      return NextResponse.json({ error: "সাব-অ্যাডমিন পাওয়া যায়নি।" }, { status: 404 });
    }
    return NextResponse.json({ user: rows[0] });
  } catch (error) {
    console.error("PATCH /api/admin/subadmins/[id] error:", error);
    return NextResponse.json(
      { error: "অনুমতি আপডেট করা যায়নি।" },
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
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 403 });
  }

  try {
    const { id } = await params;
    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      WITH disabled AS (
        UPDATE admin_users
        SET is_active = FALSE, updated_at = NOW()
        WHERE id = ${id} AND is_active = TRUE
        RETURNING id, username
      ),
      logged AS (
        INSERT INTO admin_activity (
          actor_id, actor_username, actor_role, action, entity_type, entity_id, details
        )
        SELECT
          ${actor.id}, ${actor.username}, ${actor.role}, 'deactivated',
          'subadmin', disabled.id, jsonb_build_object('username', disabled.username)
        FROM disabled
        RETURNING id
      )
      SELECT id FROM disabled
    `;
    if (!rows[0]) {
      return NextResponse.json({ error: "সাব-অ্যাডমিন পাওয়া যায়নি।" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/subadmins/[id] error:", error);
    return NextResponse.json(
      { error: "সাব-অ্যাডমিন নিষ্ক্রিয় করা যায়নি।" },
      { status: 500 }
    );
  }
}
