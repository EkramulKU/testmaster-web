import { NextRequest, NextResponse } from "next/server";
import {
  getAdminActor,
  hashSubadminPassword,
  verifySubadminPassword,
} from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";

export async function POST(req: NextRequest) {
  const actor = await getAdminActor();
  if (!actor) {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
  }

  if (actor.id === "root") {
    return NextResponse.json(
      {
        error:
          "প্রধান অ্যাডমিনের (Root) পাসওয়ার্ড নিরাপত্তার জন্য .env.local অথবা Vercel Environment Variables-এর ADMIN_PASSWORD থেকে পরিবর্তন করুন।",
      },
      { status: 400 }
    );
  }

  try {
    const body = await req.json();
    const currentPassword = String(body.current_password || "");
    const newPassword = String(body.new_password || "");

    if (!currentPassword) {
      return NextResponse.json(
        { error: "বর্তমান পাসওয়ার্ড লিখুন।" },
        { status: 400 }
      );
    }
    if (newPassword.length < 10 || newPassword.length > 200) {
      return NextResponse.json(
        { error: "নতুন পাসওয়ার্ড কমপক্ষে ১০ অক্ষরের হতে হবে।" },
        { status: 400 }
      );
    }

    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT id, username, role, password_hash
      FROM admin_users
      WHERE id = ${actor.id} AND is_active = TRUE
      LIMIT 1
    `;
    const account = rows[0];
    if (!account) {
      return NextResponse.json({ error: "অ্যাকাউন্ট পাওয়া যায়নি।" }, { status: 404 });
    }
    if (!verifySubadminPassword(currentPassword, String(account.password_hash))) {
      return NextResponse.json(
        { error: "বর্তমান পাসওয়ার্ড সঠিক নয়।" },
        { status: 400 }
      );
    }

    const newHash = hashSubadminPassword(newPassword);
    await sql`
      WITH updated AS (
        UPDATE admin_users
        SET password_hash = ${newHash}, updated_at = NOW()
        WHERE id = ${actor.id}
        RETURNING id, username, role
      )
      INSERT INTO admin_activity (
        actor_id, actor_username, actor_role, action, entity_type, entity_id, details
      )
      SELECT
        ${actor.id}, ${actor.username}, ${actor.role}, 'password_changed',
        CASE WHEN updated.role = 'superadmin' THEN 'admin' ELSE 'subadmin' END,
        updated.id,
        jsonb_build_object('username', updated.username)
      FROM updated
    `;

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/admin/password error:", error);
    return NextResponse.json(
      { error: "পাসওয়ার্ড পরিবর্তন করা যায়নি।" },
      { status: 500 }
    );
  }
}
