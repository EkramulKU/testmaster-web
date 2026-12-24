import { NextRequest, NextResponse } from "next/server";
import { getAdminActor, hashSubadminPassword } from "@/lib/auth";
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

    await ensureSchema();
    const sql = getSql();

    // Password reset action
    if (typeof body.new_password === "string") {
      const newPassword = body.new_password;
      if (newPassword.length < 10 || newPassword.length > 200) {
        return NextResponse.json(
          { error: "নতুন পাসওয়ার্ড কমপক্ষে ১০ অক্ষরের হতে হবে।" },
          { status: 400 }
        );
      }
      const passwordHash = hashSubadminPassword(newPassword);
      const rows = await sql`
        WITH updated AS (
          UPDATE admin_users
          SET password_hash = ${passwordHash}, updated_at = NOW()
          WHERE id = ${id}
          RETURNING id, username, role, can_add_videos, can_add_samples, is_active, created_at
        ),
        logged AS (
          INSERT INTO admin_activity (
            actor_id, actor_username, actor_role, action, entity_type, entity_id, details
          )
          SELECT
            ${actor.id}, ${actor.username}, ${actor.role}, 'password_reset',
            CASE WHEN updated.role = 'superadmin' THEN 'admin' ELSE 'subadmin' END,
            updated.id,
            jsonb_build_object('username', updated.username, 'role', updated.role)
          FROM updated
          RETURNING id
        )
        SELECT * FROM updated
      `;
      if (!rows[0]) {
        return NextResponse.json({ error: "অ্যাকাউন্ট পাওয়া যায়নি।" }, { status: 404 });
      }
      return NextResponse.json({ user: rows[0] });
    }

    // Reactivate action
    if (body.is_active === true) {
      const rows = await sql`
        WITH updated AS (
          UPDATE admin_users
          SET is_active = TRUE, updated_at = NOW()
          WHERE id = ${id}
          RETURNING id, username, role, can_add_videos, can_add_samples, is_active, created_at
        ),
        logged AS (
          INSERT INTO admin_activity (
            actor_id, actor_username, actor_role, action, entity_type, entity_id, details
          )
          SELECT
            ${actor.id}, ${actor.username}, ${actor.role}, 'reactivated',
            CASE WHEN updated.role = 'superadmin' THEN 'admin' ELSE 'subadmin' END,
            updated.id,
            jsonb_build_object('username', updated.username, 'role', updated.role)
          FROM updated
          RETURNING id
        )
        SELECT * FROM updated
      `;
      if (!rows[0]) {
        return NextResponse.json({ error: "অ্যাকাউন্ট পাওয়া যায়নি।" }, { status: 404 });
      }
      return NextResponse.json({ user: rows[0] });
    }

    // Role & permissions update
    const nextRole =
      body.role === "superadmin"
        ? "superadmin"
        : body.role === "subadmin"
        ? "subadmin"
        : null;

    if (
      typeof body.can_add_videos !== "boolean" ||
      typeof body.can_add_samples !== "boolean"
    ) {
      return NextResponse.json({ error: "অনুমতি নির্বাচন সঠিক নয়।" }, { status: 400 });
    }

    if (id === actor.id && nextRole === "subadmin") {
      return NextResponse.json(
        { error: "নিজের অ্যাডমিন রোল কমানো যাবে না।" },
        { status: 400 }
      );
    }

    const canAddVideos = nextRole === "superadmin" ? true : body.can_add_videos;
    const canAddSamples = nextRole === "superadmin" ? true : body.can_add_samples;

    const rows = await sql`
      WITH updated AS (
        UPDATE admin_users
        SET
          role = COALESCE(${nextRole}, role),
          can_add_videos = CASE
            WHEN COALESCE(${nextRole}, role) = 'superadmin' THEN TRUE
            ELSE ${canAddVideos}
          END,
          can_add_samples = CASE
            WHEN COALESCE(${nextRole}, role) = 'superadmin' THEN TRUE
            ELSE ${canAddSamples}
          END,
          updated_at = NOW()
        WHERE id = ${id} AND is_active = TRUE
        RETURNING id, username, role, can_add_videos, can_add_samples, is_active, created_at
      ),
      logged AS (
        INSERT INTO admin_activity (
          actor_id, actor_username, actor_role, action, entity_type, entity_id, details
        )
        SELECT
          ${actor.id}, ${actor.username}, ${actor.role}, 'permissions_updated',
          CASE WHEN updated.role = 'superadmin' THEN 'admin' ELSE 'subadmin' END,
          updated.id,
          jsonb_build_object(
            'username', updated.username,
            'role', updated.role,
            'can_add_videos', updated.can_add_videos,
            'can_add_samples', updated.can_add_samples
          )
        FROM updated
        RETURNING id
      )
      SELECT * FROM updated
    `;
    if (!rows[0]) {
      return NextResponse.json({ error: "অ্যাকাউন্ট পাওয়া যায়নি।" }, { status: 404 });
    }
    return NextResponse.json({ user: rows[0] });
  } catch (error) {
    console.error("PATCH /api/admin/subadmins/[id] error:", error);
    return NextResponse.json(
      { error: "আপডেট করা যায়নি।" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const actor = await getAdminActor();
  if (!actor || actor.role !== "superadmin") {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 403 });
  }

  try {
    const { id } = await params;
    if (id === actor.id) {
      return NextResponse.json(
        { error: "নিজের অ্যাকাউন্ট নিষ্ক্রিয় বা মুছে ফেলা যাবে না।" },
        { status: 400 }
      );
    }

    const permanent = req.nextUrl.searchParams.get("permanent") === "true";

    await ensureSchema();
    const sql = getSql();

    if (permanent) {
      const rows = await sql`
        WITH removed AS (
          DELETE FROM admin_users
          WHERE id = ${id}
          RETURNING id, username, role
        ),
        logged AS (
          INSERT INTO admin_activity (
            actor_id, actor_username, actor_role, action, entity_type, entity_id, details
          )
          SELECT
            ${actor.id}, ${actor.username}, ${actor.role}, 'deleted',
            CASE WHEN removed.role = 'superadmin' THEN 'admin' ELSE 'subadmin' END,
            removed.id,
            jsonb_build_object('username', removed.username, 'role', removed.role)
          FROM removed
          RETURNING id
        )
        SELECT id FROM removed
      `;
      if (!rows[0]) {
        return NextResponse.json({ error: "অ্যাকাউন্ট পাওয়া যায়নি।" }, { status: 404 });
      }
      return NextResponse.json({ ok: true, deleted: true });
    }

    const rows = await sql`
      WITH disabled AS (
        UPDATE admin_users
        SET is_active = FALSE, updated_at = NOW()
        WHERE id = ${id} AND is_active = TRUE
        RETURNING id, username, role
      ),
      logged AS (
        INSERT INTO admin_activity (
          actor_id, actor_username, actor_role, action, entity_type, entity_id, details
        )
        SELECT
          ${actor.id}, ${actor.username}, ${actor.role}, 'deactivated',
          CASE WHEN disabled.role = 'superadmin' THEN 'admin' ELSE 'subadmin' END,
          disabled.id,
          jsonb_build_object('username', disabled.username, 'role', disabled.role)
        FROM disabled
        RETURNING id
      )
      SELECT id FROM disabled
    `;
    if (!rows[0]) {
      return NextResponse.json({ error: "অ্যাকাউন্ট পাওয়া যায়নি।" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/subadmins/[id] error:", error);
    return NextResponse.json(
      { error: "অ্যাকাউন্ট পরিবর্তন করা যায়নি।" },
      { status: 500 }
    );
  }
}
