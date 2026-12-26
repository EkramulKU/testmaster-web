import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { ensureSchema, getSql, revalidatePublicBookData } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const actor = await getAdminActor();
  if (!actor) {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
  }
  if (actor.role !== "superadmin" && !actor.canAddVideos) {
    return NextResponse.json({ error: "ভিডিও যোগ করার অনুমতি নেই।" }, { status: 403 });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const body = await req.json();

    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const youtubeUrl = String(body.youtube_url || "").trim();
    const sortOrder = Number(body.sort_order) || 0;

    if (!title || !youtubeUrl) {
      return NextResponse.json(
        { error: "ভিডিওর শিরোনাম এবং ইউটিউব লিংক আবশ্যক।" },
        { status: 400 }
      );
    }

    const videoId = randomUUID();
    const rows = await sql`
      WITH created AS (
        INSERT INTO videos (id, title, description, youtube_url, sort_order, is_active)
        VALUES (${videoId}, ${title}, ${description}, ${youtubeUrl}, ${sortOrder}, true)
        RETURNING *
      ),
      logged AS (
        INSERT INTO admin_activity (
          actor_id, actor_username, actor_role, action, entity_type, entity_id, details
        )
        SELECT
          ${actor.id}, ${actor.username}, ${actor.role}, 'video_added',
          'video', created.id, jsonb_build_object(
            'title', created.title,
            'youtube_url', created.youtube_url,
            'description', created.description
          )
        FROM created
        RETURNING id
      )
      SELECT * FROM created
    `;
    revalidatePublicBookData();
    return NextResponse.json({ video: rows[0] }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/videos error:", err);
    return NextResponse.json(
      { error: "ভিডিও যোগ করা যায়নি।" },
      { status: 500 }
    );
  }
}
