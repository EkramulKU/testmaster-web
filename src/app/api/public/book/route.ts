import { NextResponse } from "next/server";
import { getPublicBookData } from "@/lib/db";

export const revalidate = 300;

export async function GET() {
  try {
    const data = await getPublicBookData();
    return NextResponse.json(data, {
      headers: {
        "Cache-Control":
          "public, max-age=30, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (err) {
    console.error("GET /api/public/book error:", err);
    return NextResponse.json(
      { error: "বইয়ের তথ্য লোড করা যায়নি।" },
      { status: 500 }
    );
  }
}
