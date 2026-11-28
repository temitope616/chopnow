"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit } from "@/features/admin/server/audit";
import { ActionError, adminAction, zId, zOptionalText } from "@/features/admin/server/action";

const { payments } = schema;

/**
 * Records a refund that was issued in the Paystack dashboard. ChopNow doesn't
 * move money itself here; this keeps the books in step with Paystack.
 */
export const recordRefund = adminAction(
  z.object({ id: zId, reason: zOptionalText(500) }),
  async ({ id, reason }, admin) => {
    if (!reason) throw new ActionError("Add a note, e.g. the Paystack refund reference.");
    const payment = await db.query.payments.findFirst({ where: eq(payments.id, id) });
    if (!payment) throw new ActionError("Payment not found.");
    if (payment.status !== "success") throw new ActionError("Only successful payments can be refunded.");
    await db.update(payments).set({ status: "refunded" }).where(eq(payments.id, id));
    await audit(admin, {
      action: "payment:refund",
      entityType: "payment",
      entityId: id,
      summary: `Recorded refund for ${payment.reference} (${reason})`,
    });
    revalidatePath("/admin/payments");
    return { ok: true, message: "Refund recorded" };
  },
);
