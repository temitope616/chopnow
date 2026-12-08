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
import { illustrativePhoto } from "@/config/food-photos";
import { Reveal, RevealItem } from "@/components/fx/reveal";
import { FoodCard } from "./food-card";
import { FoodImage } from "./food-image";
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
    <div className="rounded-2xl border bg-card/95 p-4 shadow-[0_24px_60px_-30px_rgb(0_0_0/0.45)] backdrop-blur sm:p-5">
      <p className="text-sm font-semibold">Popular picks today</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-3">
        {meals.map((m) => (
          <li key={m.id}>
            <Link
              href={`/restaurants/${m.restaurantSlug}/food/${m.slug}`}
              className="group flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-muted active:bg-muted"
            >
              <span className="relative size-14 shrink-0 overflow-hidden rounded-xl">
                <FoodImage
                  src={m.imageUrl}
                  fallbackSrc={illustrativePhoto(m.name)}
                  alt={m.name}
                  category={m.categorySlug}
                  sizes="56px"
                  className="size-full"
                  zoom
                />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{m.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{m.restaurantName}</span>
                <Price kobo={m.priceKobo} className="text-sm text-pepper-strong" />
              </span>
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
        <Reveal className="-mx-4 flex snap-x snap-mandatory scrollbar-none gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
          {restaurants.map((r, i) => (
            <RevealItem key={r.id} className="w-[82%] shrink-0 snap-start sm:w-auto">
              <RestaurantCard
                restaurant={r}
                delivery={quoter.quote(r.zoneId)}
                open={openState(r.openingHours, r.isOpen, now)}
                priority={i < 3}
              />
            </RevealItem>
          ))}
        </Reveal>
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
      <Reveal className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {meals.map((m) => (
          <RevealItem key={m.id} className="flex">
            <FoodCard food={m} />
          </RevealItem>
        ))}
      </Reveal>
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
