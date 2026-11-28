"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit } from "@/features/admin/server/audit";
import { ActionError, adminAction, zBool, zId, zInt, zOptionalText, zText } from "@/features/admin/server/action";
import { slugify } from "@/lib/slug";

const { foodCategories } = schema;

const fields = z.object({
  name: zText(60).min(2, "Enter a category name"),
  description: zOptionalText(200),
  sortOrder: zInt(0, 999),
  isActive: zBool,
});

export const createCategory = adminAction(fields, async (input, admin) => {
  const [row] = await db
    .insert(foodCategories)
    .values({ ...input, description: input.description ?? null, slug: slugify(input.name) })
    .returning();
  await audit(admin, {
    action: "create",
    entityType: "food_category",
    entityId: row.id,
    summary: `Created category ${row.name}`,
  });
  revalidatePath("/admin/categories");
  return { ok: true, message: "Category created" };
});

export const updateCategory = adminAction(fields.extend({ id: zId }), async ({ id, ...input }, admin) => {
  const [row] = await db
    .update(foodCategories)
    .set({ ...input, description: input.description ?? null })
    .where(eq(foodCategories.id, id))
    .returning();
  if (!row) throw new ActionError("Category not found.");
  await audit(admin, {
    action: "update",
    entityType: "food_category",
    entityId: id,
    summary: `Updated category ${row.name}`,
  });
  revalidatePath("/admin/categories");
  return { ok: true, message: "Category saved" };
});

export const deleteCategory = adminAction(z.object({ id: zId }), async ({ id }, admin) => {
  // Meals in this category keep existing; their category is cleared.
  const [row] = await db.delete(foodCategories).where(eq(foodCategories.id, id)).returning();
  if (!row) throw new ActionError("Category not found.");
  await audit(admin, {
    action: "delete",
    entityType: "food_category",
    entityId: id,
    summary: `Deleted category ${row.name}`,
  });
  revalidatePath("/admin/categories");
  return { ok: true, message: "Category deleted" };
});
