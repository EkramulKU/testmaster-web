import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getPublicBookData, getSql } from "@/lib/db";
import {
  getMergedSamplePdfCache,
  mergeWithTestMasterWatermark,
  setMergedSamplePdfCache,
} from "@/lib/sample-pdf";

export async function GET(req: NextRequest) {
  try {
    const download = req.nextUrl.searchParams.get("download") === "1";
    const hasVersionParam = Boolean(req.nextUrl.searchParams.get("v"));

    if (download) {
      const { settings } = await getPublicBookData();
      if (settings?.sample_pdf_download_enabled !== true) {
        return NextResponse.json(
          { error: "নমুনা PDF ডাউনলোড বর্তমানে বন্ধ আছে।" },
          { status: 403 }
        );
      }
    }

    const sql = getSql();
    let metaRows: Record<string, unknown>[];
    try {
      metaRows = await sql`
        SELECT id, sort_order, page_count, OCTET_LENGTH(pdf_data) AS byte_len
        FROM sample_pdfs
        WHERE is_active = TRUE
        ORDER BY sort_order ASC, id ASC
      `;
    } catch {
      await ensureSchema();
      metaRows = await sql`
        SELECT id, sort_order, page_count, OCTET_LENGTH(pdf_data) AS byte_len
        FROM sample_pdfs
        WHERE is_active = TRUE
        ORDER BY sort_order ASC, id ASC
      `;
    }

    if (metaRows.length === 0) {
      return NextResponse.json(
        { error: "এখনো কোনো নমুনা PDF যোগ করা হয়নি।" },
        { status: 404 }
      );
    }

    const signature = metaRows
      .map(
        (r) => `${r.id}:${r.sort_order}:${r.page_count}:${r.byte_len}`
      )
      .join("|");
    const hash = createHash("sha1").update(signature).digest("hex").slice(0, 16);
    const etag = `"tm-sample-${hash}"`;

    const cacheControl = download
      ? "private, no-store"
      : hasVersionParam
        ? "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"
        : "public, max-age=60, s-maxage=300, stale-while-revalidate=3600";

    if (!download && req.headers.get("if-none-match") === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: etag,
          "Cache-Control": cacheControl,
        },
      });
    }

    const cached = getMergedSamplePdfCache(signature);
    let bytes: Uint8Array;

    if (cached) {
      bytes = cached.bytes;
    } else {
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
        rows.map((row) => Buffer.from(String(row.pdf_base64), "base64"))
      );
      bytes = new Uint8Array(pdf);
      setMergedSamplePdfCache(signature, etag, bytes);
    }

    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(bytes.byteLength),
        "Content-Disposition": download
          ? 'attachment; filename="testmaster-sample-pages.pdf"'
          : 'inline; filename="testmaster-sample-pages.pdf"',
        "Cache-Control": cacheControl,
        ETag: etag,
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
