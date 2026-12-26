import { NextRequest, NextResponse } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { ensureSchema, getSql, revalidatePublicBookData } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const actor = await getAdminActor();
  if (!actor) {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
  }
  if (actor.role !== "superadmin" && !actor.canAddSamples) {
    return NextResponse.json(
      { error: "নমুনা পৃষ্ঠা যোগ করার অনুমতি নেই।" },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const sampleId = Number(id);
    if (!Number.isInteger(sampleId) || sampleId <= 0) {
      return NextResponse.json({ error: "অবৈধ নমুনা আইডি।" }, { status: 400 });
    }

    await ensureSchema();
    const sql = getSql();
    const existing = await sql`
      SELECT id FROM sample_pdfs WHERE id = ${sampleId} LIMIT 1
    `;
    if (existing.length === 0) {
      return NextResponse.json({ error: "নমুনা পাওয়া যায়নি।" }, { status: 404 });
    }

    const formData = await req.formData();
    const count = Number(formData.get("count") || 0);
    const isFinalBatch = formData.get("final") === "1";

    for (let i = 0; i < count; i++) {
      const pageIndex = Number(formData.get(`page_index_${i}`));
      const width = Number(formData.get(`width_${i}`) || 1080);
      const height = Number(formData.get(`height_${i}`) || 1528);
      const file = formData.get(`file_${i}`);

      if (
        !Number.isInteger(pageIndex) ||
        pageIndex < 1 ||
        !(file instanceof File) ||
        file.size === 0
      ) {
        continue;
      }

      const bytes = Buffer.from(await file.arrayBuffer());
      const base64 = bytes.toString("base64");
      await sql`
        INSERT INTO sample_pdf_pages (sample_id, page_index, width, height, webp_data)
        VALUES (${sampleId}, ${pageIndex}, ${width}, ${height}, decode(${base64}, 'base64'))
        ON CONFLICT (sample_id, page_index) DO UPDATE
        SET
          width = EXCLUDED.width,
          height = EXCLUDED.height,
          webp_data = EXCLUDED.webp_data
      `;
    }

    if (isFinalBatch) {
      revalidatePublicBookData();
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/admin/samples/[id]/pages error:", error);
    return NextResponse.json(
      { error: "নমুনা WebP পৃষ্ঠা সংরক্ষণ করা যায়নি।" },
      { status: 500 }
    );
  }
}
