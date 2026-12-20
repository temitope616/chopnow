"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { zBool, zId, zImage, zInt, zNairaToKobo, zOptionalText, zText } from "@/features/admin/server/action";
import { uniqueFoodSlug } from "@/features/menu/server/slug";
import { ActionError, vendorAction } from "@/features/vendor/server/action";
import { assertCanPostFood } from "@/features/vendor/server/kyc";
import { uploadImage } from "@/lib/storage";

const { foodItems, foodItemOptions, menuSections } = schema;

const revalidateMenu = () => {
  revalidatePath("/vendor/menu");
};

/** Loads a meal only if it belongs to the caller's restaurant. */
async function ownItem(id: string, restaurantId: string) {
  const item = await db.query.foodItems.findFirst({
    where: and(eq(foodItems.id, id), eq(foodItems.restaurantId, restaurantId)),
  });
  if (!item) throw new ActionError("Menu item not found.");
  return item;
}

/** A section id from the form must also belong to the caller's restaurant. */
async function ownSectionId(id: string | undefined, restaurantId: string) {
  if (!id) return null;
  const section = await db.query.menuSections.findFirst({
    where: and(eq(menuSections.id, id), eq(menuSections.restaurantId, restaurantId)),
  });
  if (!section) throw new ActionError("That menu section doesn't exist.");
  return section.id;
}

/* ---------- Sections ---------- */

export const createVendorSection = vendorAction(
  z.object({ name: zText(80).min(2, "Enter a section name") }),
  async ({ name }, ctx) => {
    assertCanPostFood(ctx);
    const existing = await db
      .select({ id: menuSections.id })
      .from(menuSections)
      .where(eq(menuSections.restaurantId, ctx.restaurant.id));
    await db.insert(menuSections).values({ restaurantId: ctx.restaurant.id, name, sortOrder: existing.length });
    revalidateMenu();
    return { ok: true, message: "Section added" };
  },
);

export const deleteVendorSection = vendorAction(z.object({ id: zId }), async ({ id }, ctx) => {
  await db.delete(menuSections).where(and(eq(menuSections.id, id), eq(menuSections.restaurantId, ctx.restaurant.id)));
  revalidateMenu();
  return { ok: true, message: "Section deleted" };
});

/* ---------- Meals ---------- */

const itemFields = z.object({
  name: zText(120).min(2, "Enter the meal name"),
  description: zOptionalText(500),
  price: zNairaToKobo.refine((k) => k > 0, "Price must be more than ₦0"),
  wasPrice: zNairaToKobo.optional(),
  menuSectionId: zId.optional(),
  foodCategoryId: zId.optional(),
  portionLabel: zOptionalText(60),
  isAvailable: zBool,
  sortOrder: zInt(0, 999).optional(),
  image: zImage,
});

async function values(input: z.output<typeof itemFields>, restaurantId: string) {
  if (input.wasPrice !== undefined && input.wasPrice <= input.price)
    throw new ActionError("For a deal, the old price must be higher than the new price.");
  return {
    name: input.name,
    description: input.description ?? null,
    priceKobo: input.price,
    compareAtPriceKobo: input.wasPrice ?? null,
    menuSectionId: await ownSectionId(input.menuSectionId, restaurantId),
    foodCategoryId: input.foodCategoryId ?? null,
    portionLabel: input.portionLabel ?? null,
    isAvailable: input.isAvailable,
    sortOrder: input.sortOrder ?? 0,
  };
}

export const createVendorItem = vendorAction(itemFields, async (input, ctx) => {
  assertCanPostFood(ctx);
  const imageUrl = input.image ? await uploadImage(input.image, "food") : null;
  const [row] = await db
    .insert(foodItems)
    .values({
      ...(await values(input, ctx.restaurant.id)),
      restaurantId: ctx.restaurant.id,
      slug: await uniqueFoodSlug(ctx.restaurant.id, input.name),
      imageUrl,
    })
    .returning({ id: foodItems.id });
  revalidateMenu();
  return { ok: true, message: "Meal added", redirectTo: `/vendor/menu/${row.id}` };
});

export const updateVendorItem = vendorAction(itemFields.extend({ id: zId }), async (input, ctx) => {
  assertCanPostFood(ctx);
  const before = await ownItem(input.id, ctx.restaurant.id);
  const imageUrl = input.image ? await uploadImage(input.image, "food") : undefined;
  await db
    .update(foodItems)
    .set({
      ...(await values(input, ctx.restaurant.id)),
      slug: before.name === input.name ? before.slug : await uniqueFoodSlug(ctx.restaurant.id, input.name, input.id),
      ...(imageUrl && { imageUrl }),
    })
    .where(and(eq(foodItems.id, input.id), eq(foodItems.restaurantId, ctx.restaurant.id)));
  revalidateMenu();
  revalidatePath(`/vendor/menu/${input.id}`);
  return { ok: true, message: "Meal saved" };
});

export const toggleVendorAvailability = vendorAction(
  z.object({ id: zId, available: zBool }),
  async ({ id, available }, ctx) => {
    await ownItem(id, ctx.restaurant.id);
    await db
      .update(foodItems)
      .set({ isAvailable: available })
      .where(and(eq(foodItems.id, id), eq(foodItems.restaurantId, ctx.restaurant.id)));
    revalidateMenu();
    return { ok: true, message: available ? "Back on the menu" : "Marked sold out" };
  },
);

export const deleteVendorItem = vendorAction(z.object({ id: zId }), async ({ id }, ctx) => {
  await ownItem(id, ctx.restaurant.id);
  await db.delete(foodItems).where(and(eq(foodItems.id, id), eq(foodItems.restaurantId, ctx.restaurant.id)));
  revalidateMenu();
  return { ok: true, message: "Meal deleted", redirectTo: "/vendor/menu" };
});

/* ---------- Options ---------- */

export const addVendorOption = vendorAction(
  z.object({
    foodItemId: zId,
    groupName: zText(60).min(1, "Enter a group, e.g. Protein"),
    name: zText(80).min(1, "Enter the option name"),
    price: zNairaToKobo.optional(),
    isRequiredGroup: zBool,
    maxSelect: zInt(1, 10),
  }),
  async (input, ctx) => {
    assertCanPostFood(ctx);
    const item = await ownItem(input.foodItemId, ctx.restaurant.id);
    const existing = await db
      .select({ id: foodItemOptions.id })
      .from(foodItemOptions)
      .where(eq(foodItemOptions.foodItemId, item.id));
    await db.insert(foodItemOptions).values({
      foodItemId: item.id,
      groupName: input.groupName,
      name: input.name,
      priceKobo: input.price ?? 0,
      isRequiredGroup: input.isRequiredGroup,
      maxSelect: input.maxSelect,
      sortOrder: existing.length,
    });
    revalidatePath(`/vendor/menu/${item.id}`);
    return { ok: true, message: "Option added" };
  },
);

export const deleteVendorOption = vendorAction(
  z.object({ id: zId, foodItemId: zId }),
  async ({ id, foodItemId }, ctx) => {
    await ownItem(foodItemId, ctx.restaurant.id);
    await db.delete(foodItemOptions).where(and(eq(foodItemOptions.id, id), eq(foodItemOptions.foodItemId, foodItemId)));
    revalidatePath(`/vendor/menu/${foodItemId}`);
    return { ok: true, message: "Option removed" };
  },
);
