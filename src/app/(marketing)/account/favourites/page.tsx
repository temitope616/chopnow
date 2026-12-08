import Link from "next/link";
import { Suspense } from "react";
import { and, eq, isNotNull } from "drizzle-orm";
import { Heart } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { db, schema } from "@/db";
import { FoodCard } from "@/features/catalog/components/food-card";
import { searchFood } from "@/features/catalog/queries";
import { requireUser } from "@/lib/dal";

export const metadata = { title: "Favourites" };

export default function FavouritesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
      <Favourites />
    </Suspense>
  );
}

async function Favourites() {
  const user = await requireUser("/account/favourites");
  const { favourites, restaurants } = schema;
  const [favRestaurants, favFood] = await Promise.all([
    db
      .select({
        id: restaurants.id,
        name: restaurants.name,
        slug: restaurants.slug,
        area: restaurants.area,
        cuisine: restaurants.cuisineTags,
      })
      .from(favourites)
      .innerJoin(restaurants, eq(restaurants.id, favourites.restaurantId))
      .where(and(eq(favourites.userId, user.id), eq(restaurants.status, "approved"))),
    db
      .select({ id: favourites.foodItemId })
      .from(favourites)
      .where(and(eq(favourites.userId, user.id), isNotNull(favourites.foodItemId))),
  ]);
  const ids = new Set(favFood.map((f) => f.id));
  const meals = ids.size ? (await searchFood({}, 200)).filter((m) => ids.has(m.id)) : [];

  if (favRestaurants.length === 0 && meals.length === 0) {
    return (
      <EmptyState
        icon={Heart}
        title="No favourites yet"
        description="Tap the heart on a restaurant or meal to keep it here for next time."
        action={
          <Button asChild>
            <Link href="/restaurants">Browse restaurants</Link>
          </Button>
        }
      />
    );
  }
  return (
    <div className="space-y-8">
      {favRestaurants.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Restaurants</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {favRestaurants.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/restaurants/${r.slug}`}
                  className="block rounded-xl border bg-card p-4 hover:border-primary/40"
                >
                  <span className="font-semibold">{r.name}</span>
                  <span className="block text-sm text-muted-foreground">{[...r.cuisine, r.area].join(" · ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {meals.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Meals</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {meals.map((m) => (
              <FoodCard key={m.id} food={m} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
