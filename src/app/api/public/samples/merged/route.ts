import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { mergeWithTestMasterWatermark } from "@/lib/sample-pdf";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await ensureSchema();
    const sql = getSql();
    const download = req.nextUrl.searchParams.get("download") === "1";

    if (download) {
      const settings = await sql`
        SELECT sample_pdf_download_enabled
        FROM book_settings
        WHERE id = 1
      `;
      if (settings[0]?.sample_pdf_download_enabled !== true) {
        return NextResponse.json(
          { error: "নমুনা PDF ডাউনলোড বর্তমানে বন্ধ আছে।" },
          { status: 403 }
        );
      }
    }

    const rows = await sql`
      SELECT encode(pdf_data, 'base64') AS pdf_base64
      FROM sample_pdfs
      WHERE is_active = TRUE
      ORDER BY sort_order ASC, id ASC
    `;
    if (rows.length === 0) {
      return NextResponse.json(
        { error: "এখনো কোনো নমুনা PDF যোগ করা হয়নি।" },
        { status: 404 }
      );
    }

    const pdf = await mergeWithTestMasterWatermark(
      rows.map((row) => Buffer.from(row.pdf_base64, "base64"))
    );
    const bytes = Buffer.from(pdf);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(bytes.byteLength),
        "Content-Disposition": download
          ? 'attachment; filename="testmaster-sample-pages.pdf"'
          : 'inline; filename="testmaster-sample-pages.pdf"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("GET /api/public/samples/merged error:", error);
    return NextResponse.json(
      { error: "নমুনা PDF তৈরি করা যায়নি।" },
      { status: 500 }
    );
  }
}
