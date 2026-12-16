import type { Metadata } from "next";
import { Suspense } from "react";
import { Store } from "lucide-react";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterSheet } from "@/features/catalog/components/filter-sheet";
import { FilterActions, NairaInput, SearchInput, SelectControl } from "@/features/catalog/components/filter-controls";
import { RestaurantCard } from "@/features/catalog/components/restaurant-card";
import { CardGridSkeleton } from "@/features/catalog/components/skeletons";
import { getDeliveryQuoter } from "@/features/catalog/delivery";
import { openState } from "@/features/catalog/hours";
import { nairaParam, oneOf, param } from "@/features/catalog/params";
import { getCuisines, listPublicRestaurants } from "@/features/catalog/queries";

export const metadata: Metadata = {
  title: "Restaurants",
  description: "Restaurants delivering Nigerian food across Lagos. See opening hours, delivery fees and menus.",
};
export const instant = true;

const SORTS = ["recommended", "fastest", "rating", "fee"] as const;

export default function RestaurantsPage({ searchParams }: PageProps<"/restaurants">) {
  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-3xl font-semibold">Restaurants</h1>
      <p className="mt-1 text-muted-foreground">Kitchens delivering across Lagos.</p>
      <Suspense fallback={<CardGridSkeleton />}>
        <RestaurantResults searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function RestaurantResults({ searchParams }: { searchParams: PageProps<"/restaurants">["searchParams"] }) {
  const sp = await searchParams;
  const q = param(sp, "q");
  const cuisine = param(sp, "cuisine", 60);
  const maxFeeKobo = nairaParam(sp, "maxFee");
  const maxTime = Number(param(sp, "maxTime", 3)) || undefined;
  const show = param(sp, "show") === "open" ? "open" : "all";
  const sort = oneOf(param(sp, "sort"), SORTS) ?? "recommended";

  const [cuisines, rows, quoter] = await Promise.all([
    getCuisines(),
    listPublicRestaurants({ q, cuisine, sort: sort === "fee" ? "recommended" : sort }),
    getDeliveryQuoter(),
  ]);
  const now = new Date();
  let list = rows
    .map((r) => ({ r, delivery: quoter.quote(r.zoneId), open: openState(r.openingHours, r.isOpen, now) }))
    .filter((x) => maxFeeKobo === undefined || x.delivery.feeKobo <= maxFeeKobo)
    .filter((x) => maxTime === undefined || x.r.prepTimeMin + 25 <= maxTime);
  if (sort === "fee") list = list.sort((a, b) => a.delivery.feeKobo - b.delivery.feeKobo);

  const openNow = list.filter((x) => x.open.open);
  const closed = show === "open" ? [] : list.filter((x) => !x.open.open);

  return (
    <div className="mt-6 space-y-6">
      <form className="flex flex-col gap-3 rounded-xl border bg-card p-4 lg:flex-row lg:items-end">
        <div className="grid flex-1 gap-1 text-xs font-medium text-muted-foreground">
          Search
          <SearchInput defaultValue={q} placeholder="Restaurant, area or cuisine" />
        </div>
        <FilterSheet
          active={
            [cuisine, maxFeeKobo, maxTime].filter(Boolean).length +
            (show === "open" ? 1 : 0) +
            (sort !== "recommended" ? 1 : 0)
          }
        >
          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
            <SelectControl
              name="cuisine"
              label="Cuisine"
              value={cuisine}
              options={[{ value: "", label: "Any cuisine" }, ...cuisines.map((c) => ({ value: c, label: c }))]}
            />
            <NairaInput name="maxFee" label="Max delivery fee" value={maxFeeKobo} />
            <SelectControl
              name="maxTime"
              label="Delivery time"
              value={maxTime ? String(maxTime) : ""}
              options={[
                { value: "", label: "Any time" },
                { value: "45", label: "Under 45 min" },
                { value: "60", label: "Under 1 hour" },
              ]}
            />
            <SelectControl
              name="show"
              label="Show"
              value={show}
              options={[
                { value: "all", label: "Open and closed" },
                { value: "open", label: "Open now only" },
              ]}
            />
            <SelectControl
              name="sort"
              label="Sort by"
              value={sort}
              options={[
                { value: "recommended", label: "Recommended" },
                { value: "fastest", label: "Fastest" },
                { value: "rating", label: "Top rated" },
                { value: "fee", label: "Lowest delivery fee" },
              ]}
            />
          </div>
          <FilterActions resetHref="/restaurants" />
        </FilterSheet>
      </form>

      {!quoter.area && (
        <p className="text-sm text-muted-foreground">
          Choose your area at the top of the page to see exact delivery fees.
        </p>
      )}

      {openNow.length === 0 && closed.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No restaurants match"
          description="Try removing a filter or searching for something else."
        />
      ) : (
        <>
          <section>
            <h2 className="mb-4 font-sans text-lg font-semibold tracking-normal">Open now ({openNow.length})</h2>
            {openNow.length === 0 ? (
              <p className="rounded-xl border border-dashed bg-card p-6 text-sm text-muted-foreground">
                None of these restaurants are open right now. Check their opening times below.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {openNow.map((x, i) => (
                  <RestaurantCard key={x.r.id} restaurant={x.r} delivery={x.delivery} open={x.open} priority={i < 3} />
                ))}
              </div>
            )}
          </section>
          {closed.length > 0 && (
            <section>
              <h2 className="mb-4 font-sans text-lg font-semibold tracking-normal text-muted-foreground">
                Closed right now ({closed.length})
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {closed.map((x) => (
                  <RestaurantCard key={x.r.id} restaurant={x.r} delivery={x.delivery} open={x.open} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
