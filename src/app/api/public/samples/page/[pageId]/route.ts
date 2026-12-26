import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ pageId: string }> }
) {
  try {
    const { pageId } = await params;
    const id = Number(pageId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "পৃষ্ঠা পাওয়া যায়নি।" }, { status: 404 });
    }

    const sql = getSql();
    const rows = await sql`
      SELECT encode(p.webp_data, 'base64') AS webp_base64
      FROM sample_pdf_pages p
      JOIN sample_pdfs s ON s.id = p.sample_id
      WHERE p.id = ${id} AND s.is_active = TRUE
      LIMIT 1
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: "পৃষ্ঠা পাওয়া যায়নি।" }, { status: 404 });
    }

    const bytes = Buffer.from(String(rows[0].webp_base64), "base64");
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("GET /api/public/samples/page/[pageId] error:", error);
    return NextResponse.json(
      { error: "নমুনা পৃষ্ঠা লোড করা যায়নি।" },
      { status: 500 }
    );
  }
}
