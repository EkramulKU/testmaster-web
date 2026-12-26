import { PDFDocument } from "pdf-lib";
import { NextRequest, NextResponse } from "next/server";
import { getAdminActor } from "@/lib/auth";
import { ensureSchema, getSql, revalidatePublicBookData } from "@/lib/db";
import { rebuildAndSaveMergedSamplePdf } from "@/lib/sample-pdf";

export const dynamic = "force-dynamic";

const MAX_PDF_SIZE = 3 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const actor = await getAdminActor();
  if (!actor) {
    return NextResponse.json({ error: "অনুমোদিত নয়।" }, { status: 401 });
  }
  if (actor.role !== "superadmin" && !actor.canAddSamples) {
    return NextResponse.json({ error: "নমুনা PDF যোগ করার অনুমতি নেই।" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const title = String(formData.get("title") || "").trim();
    const caption = String(formData.get("caption") || "").trim();
    const sortOrder = Number(formData.get("sort_order") || 0);

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "একটি PDF ফাইল নির্বাচন করুন।" }, { status: 400 });
    }
    if (file.size > MAX_PDF_SIZE) {
      return NextResponse.json(
        { error: "প্রতি PDF ফাইল সর্বোচ্চ ৩ MB হতে পারবে।" },
        { status: 413 }
      );
    }
    if (!title || title.length > 120 || caption.length > 1000) {
      return NextResponse.json(
        { error: "শিরোনাম আবশ্যক (সর্বোচ্চ ১২০ অক্ষর); ক্যাপশন সর্বোচ্চ ১০০০ অক্ষর হতে পারবে।" },
        { status: 400 }
      );
    }
    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      return NextResponse.json({ error: "ক্রম নম্বর সঠিক নয়।" }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.subarray(0, 5).toString("ascii") !== "%PDF-") {
      return NextResponse.json({ error: "ফাইলটি বৈধ PDF নয়।" }, { status: 400 });
    }

    let pageCount: number;
    try {
      pageCount = (await PDFDocument.load(bytes)).getPageCount();
    } catch {
      return NextResponse.json({ error: "PDF ফাইলটি পড়া যাচ্ছে না।" }, { status: 400 });
    }
    if (pageCount < 1) {
      return NextResponse.json({ error: "PDF-এ কোনো পৃষ্ঠা নেই।" }, { status: 400 });
    }

    const filename = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      WITH created AS (
        INSERT INTO sample_pdfs (
          title, caption, filename, pdf_data, page_count, sort_order, is_active
        )
        VALUES (
          ${title}, ${caption}, ${filename}, decode(${bytes.toString("base64")}, 'base64'),
          ${pageCount}, ${sortOrder}, true
        )
        RETURNING id, title, caption, filename, page_count, sort_order, is_active, created_at
      ),
      logged AS (
        INSERT INTO admin_activity (
          actor_id, actor_username, actor_role, action, entity_type, entity_id, details
        )
        SELECT
          ${actor.id}, ${actor.username}, ${actor.role}, 'sample_added',
          'sample_pdf', created.id::text,
          jsonb_build_object(
            'title', created.title,
            'filename', created.filename,
            'page_count', created.page_count
          )
        FROM created
        RETURNING id
      )
      SELECT * FROM created
    `;

    await rebuildAndSaveMergedSamplePdf();
    revalidatePublicBookData();
    return NextResponse.json({ sample: rows[0] }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/samples error:", error);
    return NextResponse.json(
      { error: "PDF নমুনা সংরক্ষণ করা যায়নি।" },
      { status: 500 }
    );
  }
}
