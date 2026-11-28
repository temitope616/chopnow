"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit } from "@/features/admin/server/audit";
import { ActionError, adminAction, zOptionalText } from "@/features/admin/server/action";

const { user, session } = schema;
const zUserId = z.string().min(1).max(100);

async function findUser(id: string) {
  const row = await db.query.user.findFirst({ where: eq(user.id, id) });
  if (!row) throw new ActionError("Account not found.");
  return row;
}

export const suspendUser = adminAction(
  z.object({ id: zUserId, reason: zOptionalText(500) }),
  async ({ id, reason }, admin) => {
    if (id === admin.id) throw new ActionError("You can't suspend your own account.");
    if (!reason) throw new ActionError("Give a reason for suspending this account.");
    const target = await findUser(id);
    await db.transaction(async (tx) => {
      await tx.update(user).set({ banned: true, banReason: reason }).where(eq(user.id, id));
      await tx.delete(session).where(eq(session.userId, id)); // sign them out everywhere
    });
    await audit(admin, {
      action: "suspend",
      entityType: "user",
      entityId: id,
      summary: `Suspended ${target.email} (${reason})`,
    });
    revalidatePath("/admin/customers");
    return { ok: true, message: `${target.name} suspended and signed out` };
  },
);

export const reactivateUser = adminAction(z.object({ id: zUserId }), async ({ id }, admin) => {
  const target = await findUser(id);
  await db.update(user).set({ banned: false, banReason: null, banExpires: null }).where(eq(user.id, id));
  await audit(admin, {
    action: "reactivate",
    entityType: "user",
    entityId: id,
    summary: `Reactivated ${target.email}`,
  });
  revalidatePath("/admin/customers");
  return { ok: true, message: `${target.name} reactivated` };
});

export const setUserRole = adminAction(
  z.object({ id: zUserId, role: z.enum(["customer", "admin"]) }),
  async ({ id, role }, admin) => {
    if (id === admin.id) throw new ActionError("You can't change your own role. Ask another admin.");
    const target = await findUser(id);
    await db.update(user).set({ role }).where(eq(user.id, id));
    await audit(admin, {
      action: `role:${role}`,
      entityType: "user",
      entityId: id,
      summary: `${role === "admin" ? "Granted" : "Removed"} admin access for ${target.email}`,
    });
    revalidatePath("/admin/customers");
    return {
      ok: true,
      message: role === "admin" ? `${target.name} is now an admin` : `${target.name} is no longer an admin`,
    };
  },
);
