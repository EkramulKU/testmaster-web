import { NextRequest, NextResponse } from "next/server";
import { setAdminCookie, verifyAdminCredentials } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = String(body.username || "").trim();
    const password = String(body.password || "");

    if (!verifyAdminCredentials(username, password)) {
      return NextResponse.json(
        { error: "ইউজারনেম বা পাসওয়ার্ড সঠিক নয়।" },
        { status: 401 }
      );
    }

    await setAdminCookie(username);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "লগইন প্রক্রিয়ায় ত্রুটি হয়েছে।" },
      { status: 500 }
    );
  }
}
