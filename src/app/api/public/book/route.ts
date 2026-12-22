import { NextResponse } from "next/server";
import { getPublicBookData } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPublicBookData();
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/public/book error:", err);
    return NextResponse.json(
      { error: "বইয়ের তথ্য লোড করা যায়নি।" },
      { status: 500 }
    );
  }
}
