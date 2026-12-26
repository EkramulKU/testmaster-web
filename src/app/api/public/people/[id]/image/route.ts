import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const personId = Number(id);
    if (!Number.isInteger(personId) || personId <= 0) {
      return NextResponse.json({ error: "ছবি পাওয়া যায়নি।" }, { status: 404 });
    }

    const hasVersionParam = Boolean(req.nextUrl.searchParams.get("v"));
    const cacheControl = hasVersionParam
      ? "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000"
      : "public, max-age=300, s-maxage=600, stale-while-revalidate=3600";

    const sql = getSql();
    let rows: Record<string, unknown>[];
    try {
      rows = await sql`
        SELECT
          image_mime_type,
          SUBSTR(MD5(image_data), 1, 16) AS img_hash,
          encode(image_data, 'base64') AS image_base64
        FROM publication_people
        WHERE id = ${personId} AND is_active = true AND image_data IS NOT NULL
        LIMIT 1
      `;
    } catch {
      await ensureSchema();
      rows = await sql`
        SELECT
          image_mime_type,
          SUBSTR(MD5(image_data), 1, 16) AS img_hash,
          encode(image_data, 'base64') AS image_base64
        FROM publication_people
        WHERE id = ${personId} AND is_active = true AND image_data IS NOT NULL
        LIMIT 1
      `;
    }

    if (rows.length === 0) {
      return NextResponse.json({ error: "ছবি পাওয়া যায়নি।" }, { status: 404 });
    }

    const etag = `"tm-person-${personId}-${rows[0].img_hash}"`;
    if (req.headers.get("if-none-match") === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: etag,
          "Cache-Control": cacheControl,
        },
      });
    }

    const image = Buffer.from(String(rows[0].image_base64), "base64");
    return new NextResponse(new Uint8Array(image), {
      headers: {
        "Content-Type": String(rows[0].image_mime_type),
        "Content-Length": String(image.byteLength),
        "Cache-Control": cacheControl,
        ETag: etag,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("GET /api/public/people/[id]/image error:", error);
    return NextResponse.json({ error: "ছবি লোড করা যায়নি।" }, { status: 500 });
  }
}
