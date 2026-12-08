import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentUser } from "@/lib/dal";

/** Whether the signed-in visitor has favourited this restaurant or meal (false when signed out). */
export async function isFavourite(target: { restaurantId?: string; foodItemId?: string }): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  const { favourites } = schema;
  const row = await db.query.favourites.findFirst({
    where: and(
      eq(favourites.userId, user.id),
      target.restaurantId
        ? eq(favourites.restaurantId, target.restaurantId)
        : eq(favourites.foodItemId, target.foodItemId!),
    ),
  });
  return Boolean(row);
}
