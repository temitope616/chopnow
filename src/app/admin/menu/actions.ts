"use server";

import { and, eq, ne } from "drizzle-orm";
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
  zText,
} from "@/features/admin/server/action";
import { slugify } from "@/lib/slug";
import { uploadImage } from "@/lib/storage";

const { foodItems, foodItemOptions, menuSections, restaurants } = schema;

function revalidateMenu(restaurantId: string) {
  revalidatePath(`/admin/restaurants/${restaurantId}/menu`);
  revalidatePath("/admin/menu");
}

/* ---------- Sections ---------- */

export const createSection = adminAction(
  z.object({ restaurantId: zId, name: zText(80).min(2, "Enter a section name") }),
  async ({ restaurantId, name }, admin) => {
    const existing = await db
      .select({ id: menuSections.id })
      .from(menuSections)
      .where(eq(menuSections.restaurantId, restaurantId));
    const [row] = await db.insert(menuSections).values({ restaurantId, name, sortOrder: existing.length }).returning();
    await audit(admin, {
      action: "create",
      entityType: "menu_section",
      entityId: row.id,
      summary: `Added menu section "${name}"`,
    });
    revalidateMenu(restaurantId);
    return { ok: true, message: "Section added" };
  },
);

export const deleteSection = adminAction(
  z.object({ id: zId, restaurantId: zId }),
  async ({ id, restaurantId }, admin) => {
    // Items in the section stay on the menu, just without a heading.
    await db.delete(menuSections).where(and(eq(menuSections.id, id), eq(menuSections.restaurantId, restaurantId)));
    await audit(admin, {
      action: "delete",
      entityType: "menu_section",
      entityId: id,
      summary: "Deleted a menu section",
    });
    revalidateMenu(restaurantId);
    return { ok: true, message: "Section deleted" };
  },
);

/* ---------- Items ---------- */

const itemFields = z.object({
  restaurantId: zId,
  name: zText(120).min(2, "Enter the meal name"),
  description: zOptionalText(500),
  price: zNairaToKobo.refine((k) => k > 0, "Price must be more than ₦0"),
  menuSectionId: zId.optional(),
  foodCategoryId: zId.optional(),
  portionLabel: zOptionalText(60),
  isAvailable: zBool,
  isFeatured: zBool,
  sortOrder: zInt(0, 999).optional(),
  image: zImage,
});

async function uniqueSlug(restaurantId: string, name: string, exceptId?: string) {
  const base = slugify(name) || "item";
  let slug = base;
  for (let i = 2; ; i++) {
    const clash = await db.query.foodItems.findFirst({
      where: and(
        eq(foodItems.restaurantId, restaurantId),
        eq(foodItems.slug, slug),
        exceptId ? ne(foodItems.id, exceptId) : undefined,
      ),
    });
    if (!clash) return slug;
    slug = `${base}-${i}`;
  }
}

function itemValues(input: z.output<typeof itemFields>) {
  return {
    name: input.name,
    description: input.description ?? null,
    priceKobo: input.price,
    menuSectionId: input.menuSectionId ?? null,
    foodCategoryId: input.foodCategoryId ?? null,
    portionLabel: input.portionLabel ?? null,
    isAvailable: input.isAvailable,
    isFeatured: input.isFeatured,
    sortOrder: input.sortOrder ?? 0,
  };
}

export const createFoodItem = adminAction(itemFields, async (input, admin) => {
  const restaurant = await db.query.restaurants.findFirst({ where: eq(restaurants.id, input.restaurantId) });
  if (!restaurant) throw new ActionError("Restaurant not found.");
  const imageUrl = input.image ? await uploadImage(input.image, "food") : null;
  const [row] = await db
    .insert(foodItems)
    .values({
      ...itemValues(input),
      restaurantId: input.restaurantId,
      slug: await uniqueSlug(input.restaurantId, input.name),
      imageUrl,
    })
    .returning();
  await audit(admin, {
    action: "create",
    entityType: "food_item",
    entityId: row.id,
    summary: `Added ${row.name} to ${restaurant.name}`,
    after: row,
  });
  revalidateMenu(input.restaurantId);
  return { ok: true, message: "Menu item added", redirectTo: `/admin/menu/${row.id}` };
});

export const updateFoodItem = adminAction(itemFields.extend({ id: zId }), async (input, admin) => {
  const before = await db.query.foodItems.findFirst({ where: eq(foodItems.id, input.id) });
  if (!before || before.restaurantId !== input.restaurantId) throw new ActionError("Menu item not found.");
  const imageUrl = input.image ? await uploadImage(input.image, "food") : undefined;
  const [after] = await db
    .update(foodItems)
    .set({
      ...itemValues(input),
      slug: before.name === input.name ? before.slug : await uniqueSlug(input.restaurantId, input.name, input.id),
      ...(imageUrl && { imageUrl }),
    })
    .where(eq(foodItems.id, input.id))
    .returning();
  await audit(admin, {
    action: "update",
    entityType: "food_item",
    entityId: input.id,
    summary: `Updated ${after.name}`,
    before,
    after,
  });
  revalidateMenu(input.restaurantId);
  revalidatePath(`/admin/menu/${input.id}`);
  return { ok: true, message: "Menu item saved" };
});

export const toggleFoodAvailability = adminAction(
  z.object({ id: zId, available: zBool }),
  async ({ id, available }, admin) => {
    const [row] = await db.update(foodItems).set({ isAvailable: available }).where(eq(foodItems.id, id)).returning();
    if (!row) throw new ActionError("Menu item not found.");
    await audit(admin, {
      action: available ? "available" : "unavailable",
      entityType: "food_item",
      entityId: id,
      summary: `${row.name} marked ${available ? "available" : "unavailable"}`,
    });
    revalidateMenu(row.restaurantId);
    return { ok: true, message: available ? "Marked available" : "Marked unavailable" };
  },
);

export const setFoodRemoved = adminAction(
  z.object({ id: zId, removed: zBool, reason: zOptionalText(500) }),
  async ({ id, removed, reason }, admin) => {
    if (removed && !reason) throw new ActionError("Give a reason for removing this listing.");
    const [row] = await db
      .update(foodItems)
      .set({ isRemoved: removed, removedReason: removed ? reason : null })
      .where(eq(foodItems.id, id))
      .returning();
    if (!row) throw new ActionError("Menu item not found.");
    await audit(admin, {
      action: removed ? "remove" : "restore",
      entityType: "food_item",
      entityId: id,
      summary: `${removed ? "Removed" : "Restored"} listing ${row.name}${reason ? ` (${reason})` : ""}`,
    });
    revalidateMenu(row.restaurantId);
    return { ok: true, message: removed ? "Listing removed from the site" : "Listing restored" };
  },
);

export const deleteFoodItem = adminAction(z.object({ id: zId }), async ({ id }, admin) => {
  const before = await db.query.foodItems.findFirst({ where: eq(foodItems.id, id) });
  if (!before) throw new ActionError("Menu item not found.");
  // Past orders keep their own copy of the name and price, so deleting is safe.
  await db.delete(foodItems).where(eq(foodItems.id, id));
  await audit(admin, {
    action: "delete",
    entityType: "food_item",
    entityId: id,
    summary: `Deleted ${before.name}`,
    before,
  });
  revalidateMenu(before.restaurantId);
  return { ok: true, message: "Menu item deleted", redirectTo: `/admin/restaurants/${before.restaurantId}/menu` };
});

/* ---------- Options ---------- */

export const addFoodOption = adminAction(
  z.object({
    foodItemId: zId,
    groupName: zText(60).min(1, "Enter a group, e.g. Protein"),
    name: zText(80).min(1, "Enter the option name"),
    price: zNairaToKobo.optional(),
    isRequiredGroup: zBool,
    maxSelect: zInt(1, 10),
  }),
  async (input, admin) => {
    const item = await db.query.foodItems.findFirst({ where: eq(foodItems.id, input.foodItemId) });
    if (!item) throw new ActionError("Menu item not found.");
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
    await audit(admin, {
      action: "option:add",
      entityType: "food_item",
      entityId: item.id,
      summary: `Added option "${input.name}" to ${item.name}`,
    });
    revalidatePath(`/admin/menu/${item.id}`);
    return { ok: true, message: "Option added" };
  },
);

export const deleteFoodOption = adminAction(
  z.object({ id: zId, foodItemId: zId }),
  async ({ id, foodItemId }, admin) => {
    await db.delete(foodItemOptions).where(and(eq(foodItemOptions.id, id), eq(foodItemOptions.foodItemId, foodItemId)));
    await audit(admin, {
      action: "option:delete",
      entityType: "food_item",
      entityId: foodItemId,
      summary: "Removed a meal option",
    });
    revalidatePath(`/admin/menu/${foodItemId}`);
    return { ok: true, message: "Option removed" };
  },
);
