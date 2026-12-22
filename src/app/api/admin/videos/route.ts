import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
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

    const rows = await sql`
      INSERT INTO videos (title, description, youtube_url, sort_order, is_active)
      VALUES (${title}, ${description}, ${youtubeUrl}, ${sortOrder}, true)
      RETURNING *
    `;
    return NextResponse.json({ video: rows[0] }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/videos error:", err);
    return NextResponse.json(
      { error: "ভিডিও যোগ করা যায়নি।" },
      { status: 500 }
    );
  }
}
