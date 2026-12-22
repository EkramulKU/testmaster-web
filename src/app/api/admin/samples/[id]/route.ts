import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { ensureSchema, getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const { id } = await params;
    const sampleId = Number(id);
    const body = await req.json();

    const existing = await sql`SELECT * FROM sample_pages WHERE id = ${sampleId}`;
    if (existing.length === 0) {
      return NextResponse.json({ error: "পাওয়া যায়নি।" }, { status: 404 });
    }
    const prev = existing[0];

    const updated = await sql`
      UPDATE sample_pages
      SET
        title = ${body.title !== undefined ? String(body.title).trim() : prev.title},
        caption = ${body.caption !== undefined ? String(body.caption).trim() : prev.caption},
        image_url = ${body.image_url !== undefined ? String(body.image_url).trim() : prev.image_url},
        sort_order = ${body.sort_order !== undefined ? Number(body.sort_order) : prev.sort_order},
        is_active = ${body.is_active !== undefined ? Boolean(body.is_active) : prev.is_active}
      WHERE id = ${sampleId}
      RETURNING *
    `;
    return NextResponse.json({ sample: updated[0] });
  } catch (err) {
    console.error("PATCH /api/admin/samples/[id] error:", err);
    return NextResponse.json(
      { error: "আপডেট করা যায়নি।" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const { id } = await params;
    await sql`DELETE FROM sample_pages WHERE id = ${Number(id)}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/samples/[id] error:", err);
    return NextResponse.json({ error: "মুছা যায়নি।" }, { status: 500 });
  }
}
