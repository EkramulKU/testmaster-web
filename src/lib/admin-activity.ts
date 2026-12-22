import type { AdminActor } from "@/lib/types";
import { ensureSchema, getSql } from "@/lib/db";

export async function recordAdminActivity(
  actor: AdminActor,
  action: string,
  entityType: string,
  entityId = "",
  details: Record<string, unknown> = {}
): Promise<void> {
  await ensureSchema();
  const sql = getSql();
  await sql`
    INSERT INTO admin_activity (
      actor_id, actor_username, actor_role, action, entity_type, entity_id, details
    )
    VALUES (
      ${actor.id}, ${actor.username}, ${actor.role}, ${action},
      ${entityType}, ${entityId}, ${JSON.stringify(details)}::jsonb
    )
  `;
}
