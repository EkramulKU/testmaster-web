import { NextRequest, NextResponse } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { ensureSchema, getSql, revalidatePublicBookData } from "@/lib/db";
import { rebuildAndSaveMergedSamplePdf } from "@/lib/sample-pdf";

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
    const sampleId = Number(id);
    if (!Number.isInteger(sampleId) || sampleId <= 0) {
      return NextResponse.json({ error: "অবৈধ নমুনা আইডি।" }, { status: 400 });
    }
    const body = await req.json();

    const existing = await sql`
      SELECT id, title, caption, sort_order, is_active
      FROM sample_pdfs WHERE id = ${sampleId}
    `;
    if (existing.length === 0) {
      return NextResponse.json({ error: "পাওয়া যায়নি।" }, { status: 404 });
    }
    const prev = existing[0];

    const updated = await sql`
      UPDATE sample_pdfs
      SET
        title = ${body.title !== undefined ? String(body.title).trim() : prev.title},
        caption = ${body.caption !== undefined ? String(body.caption).trim() : prev.caption},
        sort_order = ${body.sort_order !== undefined ? Number(body.sort_order) : prev.sort_order},
        is_active = ${body.is_active === true || body.is_active === false ? body.is_active : prev.is_active}
      WHERE id = ${sampleId}
      RETURNING id, title, caption, filename, page_count, sort_order, is_active, created_at
    `;
    const updatedSample = updated[0];
    if (
      updatedSample.sort_order !== prev.sort_order ||
      updatedSample.is_active !== prev.is_active
    ) {
      await rebuildAndSaveMergedSamplePdf();
    }
    revalidatePublicBookData();
    return NextResponse.json({ sample: updatedSample });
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
  const actor = await getAdminActor();
  if (!actor || actor.role !== "superadmin") {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const { id } = await params;
    const sampleId = Number(id);
    if (!Number.isInteger(sampleId) || sampleId <= 0) {
      return NextResponse.json({ error: "অবৈধ নমুনা আইডি।" }, { status: 400 });
    }
    await sql`DELETE FROM sample_pdfs WHERE id = ${sampleId}`;
    await rebuildAndSaveMergedSamplePdf();
    revalidatePublicBookData();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/samples/[id] error:", err);
    return NextResponse.json({ error: "মুছা যায়নি।" }, { status: 500 });
  }
}
