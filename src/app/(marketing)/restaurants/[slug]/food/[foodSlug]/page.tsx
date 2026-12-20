import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft, Clock } from "lucide-react";
import { Container } from "@/components/layout/container";
import { FavouriteButton } from "@/features/account/components/favourite-button";
import { isFavourite } from "@/features/account/server/favourites";
import { DemoBadge } from "@/components/shared/demo-badge";
import { Price } from "@/components/shared/price";
import { Skeleton } from "@/components/ui/skeleton";
import { AddToCart } from "@/features/cart/components/add-to-cart";
import { illustrativePhoto } from "@/config/food-photos";
import { FoodImage } from "@/features/catalog/components/food-image";
import { openState } from "@/features/catalog/hours";
import { getFoodPage } from "@/features/catalog/queries";

export const metadata: Metadata = { title: "Meal" };

export default function FoodPage({ params }: PageProps<"/restaurants/[slug]/food/[foodSlug]">) {
  return (
    <Container className="py-6 sm:py-10">
      <Suspense
        fallback={
          <div className="grid gap-8 md:grid-cols-2">
            <Skeleton className="aspect-[4/3] rounded-2xl" />
            <div className="space-y-3">
              <Skeleton className="h-8 w-2/3" />
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-40" />
            </div>
          </div>
        }
      >
        <FoodContent params={params} />
      </Suspense>
    </Container>
  );
}

async function FoodContent({ params }: { params: PageProps<"/restaurants/[slug]/food/[foodSlug]">["params"] }) {
  const { slug, foodSlug } = await params;
  const data = await getFoodPage(slug.slice(0, 100), foodSlug.slice(0, 100));
  if (!data) notFound();
  const { food, options } = data;
  const open = openState(food.restaurantHours, food.restaurantIsOpen, new Date());
  const disabledReason = !food.isAvailable ? "Sold out" : !open.open ? `Closed · ${open.label}` : undefined;

  return (
    <>
      <Link
        href={`/restaurants/${food.restaurantSlug}`}
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4" aria-hidden="true" /> {food.restaurantName}
      </Link>
      <div className="grid gap-8 md:grid-cols-2 md:items-start">
        <div data-food-photo className="relative md:sticky md:top-24">
          <FoodImage
            src={food.imageUrl}
            fallbackSrc={illustrativePhoto(food.name)}
            alt={food.name}
            category={food.categorySlug}
            sizes="(max-width: 768px) 100vw, 50vw"
            priority
            className="aspect-[4/3] rounded-3xl shadow-[0_30px_60px_-30px_rgb(0_0_0/0.5)]"
          />
          {!food.imageUrl && illustrativePhoto(food.name) && (
            <span className="absolute right-3 bottom-3 rounded-full bg-black/55 px-2.5 py-1 text-[0.6875rem] text-white backdrop-blur">
              Illustrative photo
            </span>
          )}
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {food.categoryName && <span className="text-sm text-muted-foreground">{food.categoryName}</span>}
            {food.restaurantIsDemo && <DemoBadge />}
          </div>
          <div className="mt-1 flex items-start justify-between gap-3">
            <h1 className="text-3xl font-semibold">{food.name}</h1>
            <FavouriteButton
              foodItemId={food.id}
              initial={await isFavourite({ foodItemId: food.id })}
              label={food.name}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Price
              kobo={food.priceKobo}
              compareAtKobo={food.compareAtPriceKobo ?? undefined}
              className="text-xl text-pepper-strong"
            />
            {food.portionLabel && <span className="text-sm text-muted-foreground">{food.portionLabel}</span>}
            <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
              <Clock className="size-4" aria-hidden="true" /> Ready in about {food.restaurantPrepTime} min
            </span>
          </div>
          {food.description && <p className="mt-4 text-muted-foreground">{food.description}</p>}
          {!open.open && food.isAvailable && (
            <p role="status" className="mt-4 rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">
              {food.restaurantName} is closed right now ({open.label.toLowerCase()}).
            </p>
          )}
          <div className="mt-6">
            <AddToCart
              restaurantId={food.restaurantId}
              restaurantName={food.restaurantName}
              food={{ id: food.id, name: food.name, priceKobo: food.priceKobo }}
              options={options}
              disabledReason={disabledReason}
            />
          </div>
        </div>
      </div>
    </>
  );
}
