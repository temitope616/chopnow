"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit } from "@/features/admin/server/audit";
import { ActionError, adminAction, zId, zOptionalText } from "@/features/admin/server/action";
import { sendEmail } from "@/lib/email";

const { vendorVerifications, restaurants, notifications } = schema;

async function tellVendor(userId: string, title: string, body: string) {
  await db.insert(notifications).values({ userId, type: "verification", title, body, link: "/vendor/verification" });
  const owner = await db.query.user.findFirst({ where: eq(schema.user.id, userId), columns: { email: true } });
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  if (owner)
    await sendEmail({ to: owner.email, subject: title, text: `${body}\n\n${site}/vendor/verification` }).catch(
      () => {},
    );
}

async function pending(id: string) {
  const v = await db.query.vendorVerifications.findFirst({
    where: eq(vendorVerifications.id, id),
    columns: { id: true, status: true, restaurantId: true, userId: true },
  });
  if (!v) throw new ActionError("Verification not found.");
  if (v.status !== "pending") throw new ActionError("This verification was already reviewed.");
  return v;
}

/** Approves the owner: they can post meals. A restaurant still waiting for review is approved too. */
export const approveVerification = adminAction(z.object({ id: zId }), async ({ id }, admin) => {
  const v = await pending(id);
  const restaurant = await db.transaction(async (tx) => {
    await tx
      .update(vendorVerifications)
      .set({ status: "verified", reviewedBy: admin.id, reviewedAt: new Date() })
      .where(eq(vendorVerifications.id, id));
    const [r] = await tx
      .select({ name: restaurants.name, status: restaurants.status })
      .from(restaurants)
      .where(eq(restaurants.id, v.restaurantId));
    await tx
      .update(restaurants)
      .set({ kycStatus: "verified", ...(r.status === "pending_review" && { status: "approved" as const }) })
      .where(eq(restaurants.id, v.restaurantId));
    return r;
  });
  await audit(admin, {
    action: "verification:approve",
    entityType: "restaurant",
    entityId: v.restaurantId,
    summary: `Verified the owner of ${restaurant.name}`,
  });
  await tellVendor(
    v.userId,
    `${restaurant.name} is verified`,
    "You're approved! You can now add meals, set prices and run deals on ChopNow.",
  );
  revalidatePath("/admin/verifications");
  return { ok: true, message: `${restaurant.name} verified` };
});

export const rejectVerification = adminAction(
  z.object({ id: zId, reason: zOptionalText(300) }),
  async ({ id, reason }, admin) => {
    if (!reason) throw new ActionError("Tell the vendor why, so they can fix it.");
    const v = await pending(id);
    await db.transaction(async (tx) => {
      await tx
        .update(vendorVerifications)
        .set({ status: "rejected", reviewNote: reason, reviewedBy: admin.id, reviewedAt: new Date() })
        .where(eq(vendorVerifications.id, id));
      await tx.update(restaurants).set({ kycStatus: "rejected" }).where(eq(restaurants.id, v.restaurantId));
    });
    await audit(admin, {
      action: "verification:reject",
      entityType: "restaurant",
      entityId: v.restaurantId,
      summary: `Rejected verification (${reason})`,
    });
    await tellVendor(
      v.userId,
      "Your ChopNow verification needs another look",
      `Reason: ${reason}. Please send it again.`,
    );
    revalidatePath("/admin/verifications");
    return { ok: true, message: "Verification rejected" };
  },
);
