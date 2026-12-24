import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAdminActor, hashSubadminPassword } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const actor = await getAdminActor();
  if (!actor || actor.role !== "superadmin") {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 403 });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const users = await sql`
      SELECT id, username, role, can_add_videos, can_add_samples, is_active, created_at
      FROM admin_users
      ORDER BY role ASC, created_at DESC
    `;
    return NextResponse.json({ users });
  } catch (error) {
    console.error("GET /api/admin/subadmins error:", error);
    return NextResponse.json(
      { error: "সাব-অ্যাডমিন তালিকা লোড করা যায়নি।" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const actor = await getAdminActor();
  if (!actor || actor.role !== "superadmin") {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const username = String(body.username || "").trim();
    const password = String(body.password || "");
    const role = body.role === "superadmin" ? "superadmin" : "subadmin";
    const canAddVideos = role === "superadmin" ? true : body.can_add_videos === true;
    const canAddSamples = role === "superadmin" ? true : body.can_add_samples === true;
    if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username)) {
      return NextResponse.json(
        { error: "ইউজারনেম ৩–৩২ অক্ষরের হতে হবে; ইংরেজি অক্ষর, সংখ্যা, ডট, _ বা - ব্যবহার করুন।" },
        { status: 400 }
      );
    }
    if (
      process.env.ADMIN_USERNAME &&
      username.toLowerCase() === process.env.ADMIN_USERNAME.toLowerCase()
    ) {
      return NextResponse.json(
        { error: "এই ইউজারনেমটি প্রধান অ্যাডমিনের জন্য সংরক্ষিত।" },
        { status: 409 }
      );
    }
    if (password.length < 10 || password.length > 200) {
      return NextResponse.json(
        { error: "পাসওয়ার্ড কমপক্ষে ১০ অক্ষরের হতে হবে।" },
        { status: 400 }
      );
    }

    await ensureSchema();
    const sql = getSql();
    const id = randomUUID();
    const passwordHash = hashSubadminPassword(password);
    const entityType = role === "superadmin" ? "admin" : "subadmin";
    const users = await sql`
      WITH created AS (
        INSERT INTO admin_users (
          id, username, password_hash, role, can_add_videos, can_add_samples, created_by
        )
        VALUES (
          ${id}, ${username}, ${passwordHash}, ${role}, ${canAddVideos}, ${canAddSamples}, ${actor.id}
        )
        RETURNING id, username, role, can_add_videos, can_add_samples, is_active, created_at
      ),
      logged AS (
        INSERT INTO admin_activity (
          actor_id, actor_username, actor_role, action, entity_type, entity_id, details
        )
        SELECT
          ${actor.id}, ${actor.username}, ${actor.role}, 'create', ${entityType}, created.id,
          jsonb_build_object(
            'username', created.username,
            'role', created.role,
            'can_add_videos', created.can_add_videos,
            'can_add_samples', created.can_add_samples
          )
        FROM created
        RETURNING id
      )
      SELECT * FROM created
    `;
    return NextResponse.json({ user: users[0] }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/subadmins error:", error);
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String(error.code)
        : "";
    if (code === "23505") {
      return NextResponse.json(
        { error: "এই ইউজারনেমটি ইতিমধ্যে ব্যবহৃত হয়েছে।" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "সাব-অ্যাডমিন তৈরি করা যায়নি।" },
      { status: 500 }
    );
  }
}
