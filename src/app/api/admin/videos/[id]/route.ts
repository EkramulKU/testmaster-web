import { NextRequest, NextResponse } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { ensureSchema, getSql, revalidatePublicBookData } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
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
    const videoId = id.trim();
    if (!videoId) {
      return NextResponse.json({ error: "অবৈধ ভিডিও আইডি।" }, { status: 400 });
    }
    const body = await req.json();

    const existing = await sql`SELECT * FROM videos WHERE id = ${videoId}`;
    if (existing.length === 0) {
      return NextResponse.json({ error: "পাওয়া যায়নি।" }, { status: 404 });
    }
    const prev = existing[0];

    const updated = await sql`
      UPDATE videos
      SET
        title = ${body.title !== undefined ? String(body.title).trim() : prev.title},
        description = ${body.description !== undefined ? String(body.description).trim() : prev.description},
        youtube_url = ${body.youtube_url !== undefined ? String(body.youtube_url).trim() : prev.youtube_url},
        sort_order = ${body.sort_order !== undefined ? Number(body.sort_order) : prev.sort_order},
        is_active = ${body.is_active !== undefined ? Boolean(body.is_active) : prev.is_active}
      WHERE id = ${videoId}
      RETURNING *
    `;
    revalidatePublicBookData();
    return NextResponse.json({ video: updated[0] });
  } catch (err) {
    console.error("PATCH /api/admin/videos/[id] error:", err);
    return NextResponse.json({ error: "আপডেট করা যায়নি।" }, { status: 500 });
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
    if (!id.trim()) {
      return NextResponse.json({ error: "অবৈধ ভিডিও আইডি।" }, { status: 400 });
    }
    await sql`DELETE FROM videos WHERE id = ${id.trim()}`;
    revalidatePublicBookData();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/videos/[id] error:", err);
    return NextResponse.json({ error: "মুছা যায়নি।" }, { status: 500 });
  }
}
