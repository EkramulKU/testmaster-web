import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { mergeWithTestMasterWatermark } from "@/lib/sample-pdf";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const sampleId = Number(id);
    if (!Number.isInteger(sampleId) || sampleId <= 0) {
      return NextResponse.json({ error: "নমুনা পাওয়া যায়নি।" }, { status: 404 });
    }

    const sql = getSql();
    let rows: Record<string, unknown>[];
    try {
      rows = await sql`
        SELECT encode(pdf_data, 'base64') AS pdf_base64
        FROM sample_pdfs
        WHERE id = ${sampleId} AND is_active = true
        LIMIT 1
      `;
    } catch {
      await ensureSchema();
      rows = await sql`
        SELECT encode(pdf_data, 'base64') AS pdf_base64
        FROM sample_pdfs
        WHERE id = ${sampleId} AND is_active = true
        LIMIT 1
      `;
    }
    if (rows.length === 0) {
      return NextResponse.json({ error: "নমুনা পাওয়া যায়নি।" }, { status: 404 });
    }

    const pdf = await mergeWithTestMasterWatermark([
      Buffer.from(String(rows[0].pdf_base64), "base64"),
    ]);
    const bytes = Buffer.from(pdf);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(bytes.byteLength),
        "Content-Disposition": 'inline; filename="testmaster-sample.pdf"',
        "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("GET /api/public/samples/[id] error:", error);
    return NextResponse.json(
      { error: "নমুনা PDF লোড করা যায়নি।" },
      { status: 500 }
    );
  }
}
