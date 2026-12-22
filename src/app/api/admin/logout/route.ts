import { NextResponse } from "next/server";
import { clearAdminCookie, getAdminActor } from "@/lib/auth";
import { recordAdminActivity } from "@/lib/admin-activity";

export async function POST() {
  const actor = await getAdminActor();
  await clearAdminCookie();
  if (actor?.role === "subadmin") {
    await recordAdminActivity(actor, "logout", "session");
  }
  return NextResponse.json({ ok: true });
}
