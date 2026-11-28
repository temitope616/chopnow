"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { db, schema } from "@/db";
import { zBool, zId, zImage, zInt, zNairaToKobo, zOptionalText, zTagList, zText } from "@/features/admin/server/action";
import { parseOpeningHours } from "@/features/admin/opening-hours";
import { transitionOrder, TransitionError } from "@/features/orders/server/transition";
import { ORDER_STATUS_LABELS } from "@/features/orders/transitions";
import { getMemberships, VENDOR_COOKIE } from "@/features/vendor/server/access";
import { ActionError, vendorAction } from "@/features/vendor/server/action";
import { requireUser } from "@/lib/dal";
import { uploadImage } from "@/lib/storage";

const { restaurants } = schema;

/* ---------- Orders ---------- */

const RESTAURANT_STEPS = ["confirmed", "preparing", "ready_for_pickup"] as const;

export const advanceOrder = vendorAction(
  z.object({ id: zId, to: z.enum(RESTAURANT_STEPS) }),
  async ({ id, to }, ctx) => {
    if (ctx.restaurant.status !== "approved")
      throw new ActionError("Your restaurant isn't approved to take orders yet.");
    try {
      await transitionOrder({
        orderId: id,
        to,
        actor: "restaurant",
        actorUserId: ctx.user.id,
        restaurantId: ctx.restaurant.id,
      });
    } catch (err) {
      if (err instanceof TransitionError) throw new ActionError(err.message);
      throw err;
    }
    revalidatePath("/vendor/orders");
    revalidatePath(`/vendor/orders/${id}`);
    return { ok: true, message: `Order marked ${ORDER_STATUS_LABELS[to].toLowerCase()}` };
  },
);

export const rejectOrder = vendorAction(
  z.object({ id: zId, reason: zText(500).min(3, "Tell the customer why") }),
  async ({ id, reason }, ctx) => {
    try {
      await transitionOrder({
        orderId: id,
        to: "cancelled",
        actor: "restaurant",
        actorUserId: ctx.user.id,
        reason,
        restaurantId: ctx.restaurant.id,
      });
    } catch (err) {
      if (err instanceof TransitionError) throw new ActionError(err.message);
      throw err;
    }
    revalidatePath("/vendor/orders");
    return { ok: true, message: "Order rejected. The customer has been told why." };
  },
);

/* ---------- Availability and settings ---------- */

export const setAcceptingOrders = vendorAction(z.object({ open: zBool }), async ({ open }, ctx) => {
  await db.update(restaurants).set({ isOpen: open }).where(eq(restaurants.id, ctx.restaurant.id));
  revalidatePath("/vendor", "layout");
  return { ok: true, message: open ? "You're open for orders" : "You've stopped taking orders" };
});

export const updateVendorSettings = vendorAction(
  z.object({ prepTimeMin: zInt(5, 180), minOrder: zNairaToKobo.optional(), isOpen: zBool }),
  async (input, ctx) => {
    await db
      .update(restaurants)
      .set({ prepTimeMin: input.prepTimeMin, minOrderKobo: input.minOrder ?? 0, isOpen: input.isOpen })
      .where(eq(restaurants.id, ctx.restaurant.id));
    revalidatePath("/vendor", "layout");
    return { ok: true, message: "Settings saved" };
  },
);

/* ---------- Profile ---------- */

/**
 * Only the fields a restaurant may edit. Web address, delivery zone,
 * featured/demo flags and approval status stay admin-only, and are ignored
 * here even if a request includes them.
 */
const profileFields = z
  .object({
    name: zText(120).min(2, "Enter the restaurant name"),
    description: zOptionalText(600),
    area: zText(80).min(2, "Enter the area, e.g. Yaba"),
    street: zText(200).min(3, "Enter the street address"),
    phone: zOptionalText(30),
    email: z.email("Enter a valid email").optional(),
    cuisineTags: zTagList,
    logo: zImage,
    cover: zImage,
  })
  .loose();

export const updateVendorProfile = vendorAction(profileFields, async (input, ctx) => {
  if (ctx.memberRole !== "owner") throw new ActionError("Only the restaurant owner can edit the profile.");
  const logoUrl = input.logo ? await uploadImage(input.logo, "restaurants") : undefined;
  const coverUrl = input.cover ? await uploadImage(input.cover, "restaurants") : undefined;
  await db
    .update(restaurants)
    .set({
      name: input.name,
      description: input.description ?? null,
      area: input.area,
      street: input.street,
      phone: input.phone ?? null,
      email: input.email ?? null,
      cuisineTags: input.cuisineTags,
      openingHours: parseOpeningHours(input),
      ...(logoUrl && { logoUrl }),
      ...(coverUrl && { coverUrl }),
    })
    .where(eq(restaurants.id, ctx.restaurant.id));
  revalidatePath("/vendor", "layout");
  return { ok: true, message: "Profile saved. Changes are live on your restaurant page." };
});

/* ---------- Switching restaurants (members of more than one) ---------- */

export async function switchRestaurant(restaurantId: string) {
  const user = await requireUser("/vendor");
  const memberships = await getMemberships(user.id);
  if (!memberships.some((m) => m.id === restaurantId)) return { ok: false as const };
  (await cookies()).set(VENDOR_COOKIE, restaurantId, {
    path: "/vendor",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath("/vendor", "layout");
  return { ok: true as const };
}
