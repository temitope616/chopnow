"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit } from "@/features/admin/server/audit";
import { ActionError, adminAction, zId, zOptionalText } from "@/features/admin/server/action";

const { deliveryRiders, user } = schema;

export const registerRider = adminAction(
  z.object({
    email: z.email("Enter the rider's account email"),
    vehicleType: z.enum(["motorcycle", "bicycle", "car"]),
    plateNumber: zOptionalText(20),
  }),
  async ({ email, vehicleType, plateNumber }, admin) => {
    const account = await db.query.user.findFirst({ where: eq(user.email, email.toLowerCase()) });
    if (!account) throw new ActionError("No account uses that email. Ask the rider to sign up first.");
    const lagos = await db.query.cities.findFirst();
    await db
      .insert(deliveryRiders)
      .values({
        userId: account.id,
        vehicleType,
        plateNumber: plateNumber ?? null,
        status: "approved",
        cityId: lagos?.id,
      })
      .onConflictDoUpdate({ target: deliveryRiders.userId, set: { vehicleType, plateNumber: plateNumber ?? null } });
    await audit(admin, {
      action: "create",
      entityType: "rider",
      entityId: account.id,
      summary: `Registered rider ${email}`,
    });
    revalidatePath("/admin/riders");
    return { ok: true, message: `${account.name} registered as a rider` };
  },
);

export const setRiderStatus = adminAction(
  z.object({ id: zId, status: z.enum(["approved", "suspended", "pending_review"]) }),
  async ({ id, status }, admin) => {
    const [row] = await db
      .update(deliveryRiders)
      .set({ status, ...(status !== "approved" && { isAvailable: false }) })
      .where(eq(deliveryRiders.id, id))
      .returning();
    if (!row) throw new ActionError("Rider not found.");
    await audit(admin, {
      action: `rider:${status}`,
      entityType: "rider",
      entityId: id,
      summary: `Rider status set to ${status}`,
    });
    revalidatePath("/admin/riders");
    return {
      ok: true,
      message: `Rider ${status === "approved" ? "approved" : status === "suspended" ? "suspended" : "updated"}`,
    };
  },
);
