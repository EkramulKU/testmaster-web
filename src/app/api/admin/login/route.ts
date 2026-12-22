import { NextRequest, NextResponse } from "next/server";
import { authenticateAdmin, setAdminCookie } from "@/lib/auth";
import { recordAdminActivity } from "@/lib/admin-activity";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = String(body.username || "").trim();
    const password = String(body.password || "");

    const actor = await authenticateAdmin(username, password);
    if (!actor) {
      return NextResponse.json(
        { error: "ইউজারনেম বা পাসওয়ার্ড সঠিক নয়।" },
        { status: 401 }
      );
    }

    if (actor.role === "subadmin") {
      await recordAdminActivity(actor, "login", "session");
    }
    await setAdminCookie(actor);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/admin/login error:", error);
    return NextResponse.json(
      { error: "লগইন কনফিগারেশন বা প্রক্রিয়ায় ত্রুটি হয়েছে।" },
      { status: 500 }
    );
  }
}
