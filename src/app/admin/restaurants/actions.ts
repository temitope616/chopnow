"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit } from "@/features/admin/server/audit";
import {
  ActionError,
  adminAction,
  zBool,
  zId,
  zImage,
  zInt,
  zNairaToKobo,
  zOptionalText,
  zTagList,
  zText,
} from "@/features/admin/server/action";
import { parseOpeningHours } from "@/features/admin/opening-hours";
import { slugify } from "@/lib/slug";
import { uploadImage } from "@/lib/storage";

const { restaurants, restaurantMembers, user, deliveryZones } = schema;

const restaurantFields = z
  .object({
    name: zText(120).min(2, "Enter the restaurant name"),
    slug: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? slugify(v) : undefined)),
    description: zOptionalText(600),
    zoneId: zId.optional(),
    area: zText(80).min(2, "Enter the area, e.g. Yaba"),
    street: zText(200).min(3, "Enter the street address"),
    phone: zOptionalText(30),
    email: z.email("Enter a valid email").optional(),
    cuisineTags: zTagList,
    prepTimeMin: zInt(5, 180),
    minOrder: zNairaToKobo.optional(),
    isOpen: zBool,
    isFeatured: zBool,
    isDemo: zBool,
    logo: zImage,
    cover: zImage,
  })
  .loose(); // keeps hours_* fields for parseOpeningHours

async function cityForZone(zoneId: string | undefined) {
  if (zoneId) {
    const zone = await db.query.deliveryZones.findFirst({ where: eq(deliveryZones.id, zoneId) });
    if (!zone) throw new ActionError("That delivery zone no longer exists.");
    return zone.cityId;
  }
  const lagos = await db.query.cities.findFirst();
  if (!lagos) throw new ActionError("Add a city in Settings before creating restaurants.");
  return lagos.id;
}

async function buildValues(input: z.output<typeof restaurantFields>) {
  const values = {
    name: input.name,
    description: input.description ?? null,
    zoneId: input.zoneId ?? null,
    cityId: await cityForZone(input.zoneId),
    area: input.area,
    street: input.street,
    phone: input.phone ?? null,
    email: input.email ?? null,
    cuisineTags: input.cuisineTags,
    prepTimeMin: input.prepTimeMin,
    minOrderKobo: input.minOrder ?? 0,
    isOpen: input.isOpen,
    isFeatured: input.isFeatured,
    isDemo: input.isDemo,
    openingHours: parseOpeningHours(input),
  };
  const logoUrl = input.logo ? await uploadImage(input.logo, "restaurants") : undefined;
  const coverUrl = input.cover ? await uploadImage(input.cover, "restaurants") : undefined;
  return { ...values, ...(logoUrl && { logoUrl }), ...(coverUrl && { coverUrl }) };
}

export const createRestaurant = adminAction(restaurantFields, async (input, admin) => {
  const values = await buildValues(input);
  const [row] = await db
    .insert(restaurants)
    .values({ ...values, slug: input.slug || slugify(input.name), status: "approved" })
    .returning();
  await audit(admin, {
    action: "create",
    entityType: "restaurant",
    entityId: row.id,
    summary: `Created restaurant ${row.name}`,
    after: row,
  });
  revalidatePath("/admin/restaurants");
  return { ok: true, message: "Restaurant created", redirectTo: `/admin/restaurants/${row.id}` };
});

export const updateRestaurant = adminAction(restaurantFields.extend({ id: zId }), async (input, admin) => {
  const before = await db.query.restaurants.findFirst({ where: eq(restaurants.id, input.id) });
  if (!before) throw new ActionError("Restaurant not found.");
  const values = await buildValues(input);
  const [after] = await db
    .update(restaurants)
    .set({ ...values, slug: input.slug || before.slug })
    .where(eq(restaurants.id, input.id))
    .returning();
  await audit(admin, {
    action: "update",
    entityType: "restaurant",
    entityId: input.id,
    summary: `Updated ${after.name}`,
    before,
    after,
  });
  revalidatePath(`/admin/restaurants/${input.id}`);
  return { ok: true, message: "Restaurant saved" };
});

const statusSchema = z.object({
  id: zId,
  status: z.enum(["approved", "rejected", "suspended", "pending_review"]),
  reason: zOptionalText(500),
});

export const setRestaurantStatus = adminAction(statusSchema, async ({ id, status, reason }, admin) => {
  if ((status === "rejected" || status === "suspended") && !reason) throw new ActionError("Give a reason.");
  const before = await db.query.restaurants.findFirst({ where: eq(restaurants.id, id) });
  if (!before) throw new ActionError("Restaurant not found.");
  await db
    .update(restaurants)
    .set({ status, statusReason: reason ?? null })
    .where(eq(restaurants.id, id));
  await audit(admin, {
    action: `status:${status}`,
    entityType: "restaurant",
    entityId: id,
    summary: `${before.name}: ${before.status} → ${status}${reason ? ` (${reason})` : ""}`,
  });
  revalidatePath("/admin/restaurants");
  revalidatePath(`/admin/restaurants/${id}`);
  return { ok: true, message: `Restaurant ${status.replace("_", " ")}` };
});

export const deleteRestaurant = adminAction(z.object({ id: zId }), async ({ id }, admin) => {
  const before = await db.query.restaurants.findFirst({ where: eq(restaurants.id, id) });
  if (!before) throw new ActionError("Restaurant not found.");
  const hasOrders = await db.query.orders.findFirst({ where: eq(schema.orders.restaurantId, id) });
  if (hasOrders) throw new ActionError("This restaurant has orders, so it can't be deleted. Suspend it instead.");
  await db.delete(restaurants).where(eq(restaurants.id, id));
  await audit(admin, {
    action: "delete",
    entityType: "restaurant",
    entityId: id,
    summary: `Deleted ${before.name}`,
    before,
  });
  revalidatePath("/admin/restaurants");
  return { ok: true, message: "Restaurant deleted", redirectTo: "/admin/restaurants" };
});

export const addRestaurantMember = adminAction(
  z.object({
    restaurantId: zId,
    email: z.email("Enter the person's account email"),
    memberRole: z.enum(["owner", "staff"]),
  }),
  async ({ restaurantId, email, memberRole }, admin) => {
    const member = await db.query.user.findFirst({ where: eq(user.email, email.toLowerCase()) });
    if (!member) throw new ActionError("No account uses that email. Ask them to sign up first.");
    await db
      .insert(restaurantMembers)
      .values({ restaurantId, userId: member.id, memberRole })
      .onConflictDoUpdate({ target: [restaurantMembers.restaurantId, restaurantMembers.userId], set: { memberRole } });
    await audit(admin, {
      action: "member:add",
      entityType: "restaurant",
      entityId: restaurantId,
      summary: `Gave ${email} ${memberRole} access`,
    });
    revalidatePath(`/admin/restaurants/${restaurantId}`);
    return { ok: true, message: `${member.name} added as ${memberRole}` };
  },
);

export const removeRestaurantMember = adminAction(
  z.object({ id: zId, restaurantId: zId }),
  async ({ id, restaurantId }, admin) => {
    await db
      .delete(restaurantMembers)
      .where(and(eq(restaurantMembers.id, id), eq(restaurantMembers.restaurantId, restaurantId)));
    await audit(admin, {
      action: "member:remove",
      entityType: "restaurant",
      entityId: restaurantId,
      summary: "Removed a team member",
    });
    revalidatePath(`/admin/restaurants/${restaurantId}`);
    return { ok: true, message: "Access removed" };
  },
);
