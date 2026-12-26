import { NextRequest, NextResponse } from "next/server";
import { getPublicBookData, getSql } from "@/lib/db";
import {
  getWarmMergedSamplePdf,
  rebuildAndSaveMergedSamplePdf,
  setWarmMergedSamplePdf,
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

    const cacheControl = download
      ? "private, no-store"
      : hasVersionParam
        ? "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"
        : "public, max-age=60, s-maxage=300, stale-while-revalidate=3600";

    const ifNoneMatch = req.headers.get("if-none-match");

    // 1. Zero-DB warm memory fast path
    const warm = getWarmMergedSamplePdf();
    if (warm) {
      if (!download && ifNoneMatch === warm.etag) {
        return new NextResponse(null, {
          status: 304,
          headers: {
            ETag: warm.etag,
            "Cache-Control": cacheControl,
          },
        });
      }
      return new NextResponse(Buffer.from(warm.bytes), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Length": String(warm.bytes.byteLength),
          "Content-Disposition": download
            ? 'attachment; filename="testmaster-sample-pages.pdf"'
            : 'inline; filename="testmaster-sample-pages.pdf"',
          "Cache-Control": cacheControl,
          ETag: warm.etag,
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const sql = getSql();

    // 2. Lightweight ETag validation before fetching PDF bytes on cold start
    if (!download && ifNoneMatch) {
      try {
        const etagRows = await sql`
          SELECT etag FROM merged_sample_pdf WHERE id = 1 LIMIT 1
        `;
        if (etagRows.length > 0 && String(etagRows[0].etag) === ifNoneMatch) {
          return new NextResponse(null, {
            status: 304,
            headers: {
              ETag: ifNoneMatch,
              "Cache-Control": cacheControl,
            },
          });
        }
      } catch {
        // Table not yet created; fall through to read/backfill below.
      }
    }

    // 3. Read pre-merged, pre-watermarked PDF directly from `merged_sample_pdf`
    let savedRows: Record<string, unknown>[] = [];
    try {
      savedRows = await sql`
        SELECT etag, encode(pdf_data, 'base64') AS pdf_base64
        FROM merged_sample_pdf
        WHERE id = 1
        LIMIT 1
      `;
    } catch {
      savedRows = [];
    }

    let etag: string;
    let bytes: Uint8Array;

    if (savedRows.length > 0) {
      etag = String(savedRows[0].etag);
      bytes = new Uint8Array(
        Buffer.from(String(savedRows[0].pdf_base64), "base64")
      );
      setWarmMergedSamplePdf(etag, bytes);
    } else {
      // One-time self-healing backfill if `merged_sample_pdf` was never built yet
      const built = await rebuildAndSaveMergedSamplePdf();
      if (!built) {
        return NextResponse.json(
          { error: "এখনো কোনো নমুনা PDF যোগ করা হয়নি।" },
          { status: 404 }
        );
      }
      etag = built.etag;
      bytes = built.bytes;
    }

    if (!download && ifNoneMatch === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: etag,
          "Cache-Control": cacheControl,
        },
      });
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
      { error: "নমুনা PDF লোড করা যায়নি।" },
      { status: 500 }
    );
  }
}
