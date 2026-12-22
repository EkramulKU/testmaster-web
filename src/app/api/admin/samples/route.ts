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
    const caption = String(body.caption || "").trim();
    const imageUrl = String(body.image_url || "").trim();
    const sortOrder = Number(body.sort_order) || 0;

    if (!title || !imageUrl) {
      return NextResponse.json(
        { error: "শিরোনাম এবং ছবির লিংক আবশ্যক।" },
        { status: 400 }
      );
    }

    const rows = await sql`
      INSERT INTO sample_pages (title, caption, image_url, sort_order, is_active)
      VALUES (${title}, ${caption}, ${imageUrl}, ${sortOrder}, true)
      RETURNING *
    `;
    return NextResponse.json({ sample: rows[0] }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/samples error:", err);
    return NextResponse.json(
      { error: "নমুনা পৃষ্ঠা যোগ করা যায়নি।" },
      { status: 500 }
    );
  }
}
