import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { CategoryTiles } from "@/features/catalog/components/category-tiles";
import { FilterSheet } from "@/features/catalog/components/filter-sheet";
import { FilterActions, NairaInput, SearchInput, SelectControl } from "@/features/catalog/components/filter-controls";
import { FoodCard } from "@/features/catalog/components/food-card";
import { CardGridSkeleton, TileRowSkeleton } from "@/features/catalog/components/skeletons";
import { nairaParam, oneOf, param } from "@/features/catalog/params";
import { getCategories, searchFood } from "@/features/catalog/queries";

export const metadata: Metadata = {
  title: "Explore food",
  description: "Search Nigerian meals from restaurants across Lagos: rice, swallow, grills, breakfast and drinks.",
};
export const instant = true;

const SORTS = ["recommended", "popular", "price_asc", "price_desc"] as const;

export default function ExplorePage({ searchParams }: PageProps<"/explore">) {
  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-3xl font-semibold">Explore food</h1>
      <p className="mt-1 text-muted-foreground">Find the meal you&apos;re craving, then pick your options.</p>
      <Suspense fallback={<ExploreSkeleton />}>
        <ExploreResults searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

function ExploreSkeleton() {
  return (
    <div className="mt-6 space-y-6">
      <TileRowSkeleton />
      <CardGridSkeleton count={8} aspect="aspect-[4/3]" cols="grid-cols-2 md:grid-cols-3 lg:grid-cols-4" />
    </div>
  );
}

async function ExploreResults({ searchParams }: { searchParams: PageProps<"/explore">["searchParams"] }) {
  const sp = await searchParams;
  const q = param(sp, "q");
  const category = param(sp, "category", 60);
  const minKobo = nairaParam(sp, "min");
  const maxKobo = nairaParam(sp, "max");
  const sort = oneOf(param(sp, "sort"), SORTS) ?? "recommended";

  const [categories, meals] = await Promise.all([getCategories(), searchFood({ q, category, minKobo, maxKobo, sort })]);
  const activeCategory = categories.find((c) => c.slug === category);

  return (
    <div className="mt-6 space-y-6">
      <CategoryTiles categories={categories} active={category} />

      <form className="flex flex-col gap-3 rounded-xl border bg-card p-4 lg:flex-row lg:items-end">
        {category && <input type="hidden" name="category" value={category} />}
        <div className="grid flex-1 gap-1 text-xs font-medium text-muted-foreground">
          Search
          <SearchInput defaultValue={q} placeholder="Meal or restaurant" />
        </div>
        <FilterSheet
          active={[minKobo, maxKobo].filter((v) => v !== undefined).length + (sort !== "recommended" ? 1 : 0)}
        >
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <NairaInput name="min" label="Min price" value={minKobo} />
            <NairaInput name="max" label="Max price" value={maxKobo} />
            <SelectControl
              name="sort"
              label="Sort by"
              value={sort}
              className="col-span-2"
              options={[
                { value: "recommended", label: "Recommended" },
                { value: "popular", label: "Most ordered" },
                { value: "price_asc", label: "Price: low to high" },
                { value: "price_desc", label: "Price: high to low" },
              ]}
            />
          </div>
          <FilterActions resetHref="/explore" />
        </FilterSheet>
      </form>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {meals.length} {meals.length === 1 ? "meal" : "meals"}
        {activeCategory && ` in ${activeCategory.name}`}
        {q && ` matching “${q}”`}
      </p>

      {meals.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No meals found"
          description="Try another search, a different category, or widen the price range."
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {meals.map((m) => (
            <FoodCard key={m.id} food={m} />
          ))}
        </div>
      )}
    </div>
  );
}
