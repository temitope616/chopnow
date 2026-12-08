"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { addressFields, saveAddress } from "@/features/account/server/addresses";
import { ActionError, customerAction } from "@/features/account/server/action";
import { nigerianPhoneSchema } from "@/lib/validation";

const { addresses, user, favourites, notifications } = schema;

/* ---------- Addresses ---------- */

export const saveAddressAction = customerAction(
  addressFields.extend({ id: z.uuid().optional() }),
  async ({ id, ...input }, u) => {
    try {
      await saveAddress(u.id, input, id);
    } catch (err) {
      throw new ActionError(err instanceof Error ? err.message : "Couldn't save the address.");
    }
    revalidatePath("/account/addresses");
    revalidatePath("/checkout");
    return { ok: true, message: id ? "Address updated" : "Address saved" };
  },
);

export const deleteAddressAction = customerAction(z.object({ id: z.uuid() }), async ({ id }, u) => {
  const [row] = await db
    .delete(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.userId, u.id)))
    .returning();
  if (!row) throw new ActionError("Address not found.");
  if (row.isDefault) {
    const next = await db.query.addresses.findFirst({ where: eq(addresses.userId, u.id) });
    if (next) await db.update(addresses).set({ isDefault: true }).where(eq(addresses.id, next.id));
  }
  revalidatePath("/account/addresses");
  return { ok: true, message: "Address deleted" };
});

/* ---------- Profile ---------- */

export const updateProfileAction = customerAction(
  z.object({ name: z.string().trim().min(2, "Enter your name").max(80), phone: nigerianPhoneSchema.optional() }),
  async ({ name, phone }, u) => {
    await db
      .update(user)
      .set({ name, phone: phone ?? null })
      .where(eq(user.id, u.id));
    revalidatePath("/account", "layout");
    return { ok: true, message: "Profile saved" };
  },
);

/* ---------- Favourites ---------- */

const favouriteTarget = z
  .object({ restaurantId: z.uuid().optional(), foodItemId: z.uuid().optional() })
  .refine((v) => Boolean(v.restaurantId) !== Boolean(v.foodItemId));

/** Adds or removes a favourite. Returns the new state for the heart button. */
export async function toggleFavourite(target: { restaurantId?: string; foodItemId?: string }) {
  const { requireUser } = await import("@/lib/dal");
  const u = await requireUser();
  const parsed = favouriteTarget.safeParse(target);
  if (!parsed.success) return { ok: false as const };
  const { restaurantId, foodItemId } = parsed.data;
  const where = and(
    eq(favourites.userId, u.id),
    restaurantId ? eq(favourites.restaurantId, restaurantId) : isNull(favourites.restaurantId),
    foodItemId ? eq(favourites.foodItemId, foodItemId) : isNull(favourites.foodItemId),
  );
  const existing = await db.query.favourites.findFirst({ where });
  if (existing) {
    await db.delete(favourites).where(eq(favourites.id, existing.id));
  } else {
    await db
      .insert(favourites)
      .values({ userId: u.id, restaurantId: restaurantId ?? null, foodItemId: foodItemId ?? null })
      .onConflictDoNothing();
  }
  revalidatePath("/account/favourites");
  return { ok: true as const, favourite: !existing };
}

/* ---------- Notifications ---------- */

export const markNotificationsRead = customerAction(z.object({}), async (_input, u) => {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, u.id), isNull(notifications.readAt)));
  revalidatePath("/account", "layout");
  return { ok: true, message: "All caught up" };
});
