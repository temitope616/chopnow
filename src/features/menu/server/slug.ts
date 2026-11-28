import "server-only";
import { and, eq, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { slugify } from "@/lib/slug";

/** A web-address slug for a meal, unique within its restaurant ("jollof-rice", "jollof-rice-2"…). */
export async function uniqueFoodSlug(restaurantId: string, name: string, exceptId?: string): Promise<string> {
  const base = slugify(name) || "item";
  let slug = base;
  for (let i = 2; ; i++) {
    const clash = await db.query.foodItems.findFirst({
      where: and(
        eq(schema.foodItems.restaurantId, restaurantId),
        eq(schema.foodItems.slug, slug),
        exceptId ? ne(schema.foodItems.id, exceptId) : undefined,
      ),
    });
    if (!clash) return slug;
    slug = `${base}-${i}`;
  }
}
