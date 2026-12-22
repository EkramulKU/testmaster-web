import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureSchema();
    const { id } = await params;
    const personId = Number(id);
    if (!Number.isInteger(personId) || personId <= 0) {
      return NextResponse.json({ error: "ছবি পাওয়া যায়নি।" }, { status: 404 });
    }

    const sql = getSql();
    const rows = await sql`
      SELECT image_mime_type, encode(image_data, 'base64') AS image_base64
      FROM publication_people
      WHERE id = ${personId} AND is_active = true AND image_data IS NOT NULL
      LIMIT 1
    `;
    if (rows.length === 0) {
      return NextResponse.json({ error: "ছবি পাওয়া যায়নি।" }, { status: 404 });
    }

    const image = Buffer.from(rows[0].image_base64, "base64");
    return new NextResponse(new Uint8Array(image), {
      headers: {
        "Content-Type": rows[0].image_mime_type,
        "Content-Length": String(image.byteLength),
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("GET /api/public/people/[id]/image error:", error);
    return NextResponse.json({ error: "ছবি লোড করা যায়নি।" }, { status: 500 });
  }
}
