import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, Store } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Price } from "@/components/shared/price";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";
import { getDeliveryQuoter } from "../delivery";
import { openState } from "../hours";
import { getActiveOffers, getCategories, listPublicRestaurants, searchFood } from "../queries";
import { CategoryAccordion } from "./category-accordion";
import { CategoryTiles } from "./category-tiles";
import { FoodCard } from "./food-card";
import { OfferCard } from "./offer-card";
import { RestaurantCard } from "./restaurant-card";

/*
 * Homepage sections. Each reads the database at request time (never during
 * the build), so admin changes appear on the next page load. Wrap each one in
 * <Suspense> with a skeleton.
 */

const seeAll = (href: string, label = "See all") => (
  <Button variant="ghost" size="sm" asChild>
    <Link href={href}>
      {label} <ArrowRight data-icon="inline-end" />
    </Link>
  </Button>
);

export async function HeroPicks() {
  await connection();
  const meals = (await searchFood({}, 4)).filter((m) => m.isAvailable).slice(0, 3);
  if (meals.length === 0) return null;
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-sm">
      <p className="text-sm font-medium text-muted-foreground">Popular picks today</p>
      <ul className="mt-3 divide-y">
        {meals.map((m) => (
          <li key={m.id}>
            <Link
              href={`/restaurants/${m.restaurantSlug}/food/${m.slug}`}
              className="flex items-center justify-between gap-4 py-3 hover:text-primary"
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{m.name}</span>
                <span className="block truncate text-sm text-muted-foreground">{m.restaurantName}</span>
              </span>
              <Price kobo={m.priceKobo} className="shrink-0 text-pepper-strong" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function CategoriesSection() {
  await connection();
  const categories = await getCategories();
  return (
    <>
      <CategoryAccordion categories={categories} />
      <div className="lg:hidden">
        <CategoryTiles categories={categories} />
      </div>
    </>
  );
}

export async function PopularRestaurants() {
  await connection();
  const [restaurants, quoter] = await Promise.all([listPublicRestaurants({}, 6), getDeliveryQuoter()]);
  const now = new Date();
  return (
    <section>
      <SectionHeading
        title="Popular restaurants"
        description={quoter.area ? `Delivery fees to ${quoter.area}` : "Choose your area to see exact delivery fees"}
        action={seeAll("/restaurants")}
        className="mb-5"
      />
      {restaurants.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No restaurants yet"
          description="Restaurants appear here once they're approved."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {restaurants.map((r, i) => (
            <RestaurantCard
              key={r.id}
              restaurant={r}
              delivery={quoter.quote(r.zoneId)}
              open={openState(r.openingHours, r.isOpen, now)}
              priority={i < 3}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export async function PopularMeals() {
  await connection();
  const meals = (await searchFood({}, 8)).filter((m) => m.isAvailable);
  if (meals.length === 0) return null;
  return (
    <section>
      <SectionHeading
        title="Popular meals"
        description="Nigerian favourites from restaurants near you"
        action={seeAll("/explore")}
        className="mb-5"
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {meals.map((m) => (
          <FoodCard key={m.id} food={m} />
        ))}
      </div>
    </section>
  );
}

export async function OffersSection() {
  await connection();
  const offers = await getActiveOffers(3);
  if (offers.length === 0) return null; // no invented deals
  return (
    <section>
      <SectionHeading
        title="Offers"
        description="Codes you can use at checkout today"
        action={seeAll("/offers", "All offers")}
        className="mb-5"
      />
      <div className="grid gap-4 md:grid-cols-3">
        {offers.map((o) => (
          <OfferCard key={o.id} offer={o} />
        ))}
      </div>
    </section>
  );
}
