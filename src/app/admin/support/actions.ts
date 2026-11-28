"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit } from "@/features/admin/server/audit";
import { ActionError, adminAction, zId, zOptionalText } from "@/features/admin/server/action";

const { supportTickets, notifications } = schema;

export const replyToTicket = adminAction(
  z.object({ id: zId, status: z.enum(["open", "in_progress", "resolved", "closed"]), reply: zOptionalText(2000) }),
  async ({ id, status, reply }, admin) => {
    const ticket = await db.query.supportTickets.findFirst({ where: eq(supportTickets.id, id) });
    if (!ticket) throw new ActionError("Ticket not found.");
    await db.transaction(async (tx) => {
      await tx
        .update(supportTickets)
        .set({ status, assignedTo: admin.id, ...(reply && { adminReply: reply }) })
        .where(eq(supportTickets.id, id));
      if (reply) {
        await tx.insert(notifications).values({
          userId: ticket.userId,
          type: "support_reply",
          title: `Reply to "${ticket.subject}"`,
          body: reply.slice(0, 280),
          link: "/account/support",
        });
      }
    });
    await audit(admin, {
      action: "ticket:update",
      entityType: "support_ticket",
      entityId: id,
      summary: `Ticket "${ticket.subject}" → ${status}${reply ? " (replied)" : ""}`,
    });
    revalidatePath("/admin/support");
    return { ok: true, message: reply ? "Reply sent" : "Ticket updated" };
  },
);
