import "server-only";
import { headers } from "next/headers";
import { db, schema } from "@/db";
import type { SessionUser } from "@/lib/dal";

type AuditEntry = {
  action: string;
  entityType: string;
  entityId?: string | null;
  summary?: string;
  before?: unknown;
  after?: unknown;
};

/** Writes one row to the append-only admin audit log. */
export async function audit(actor: SessionUser, entry: AuditEntry): Promise<void> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
  await db.insert(schema.adminAuditLogs).values({
    actorId: actor.id,
    actorEmail: actor.email,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId ?? null,
    summary: entry.summary,
    before: entry.before ?? null,
    after: entry.after ?? null,
    ip,
  });
}
