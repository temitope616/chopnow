import Link from "next/link";
import { Plus } from "lucide-react";
import { illustrativePhoto } from "@/config/food-photos";
import { formatNaira } from "@/lib/money";
import type { FoodCardData } from "../queries";
import { FoodImage } from "./food-image";

/** Meal card: real photo, price pill, short description. Opens the meal page to choose options and add to cart. */
export function FoodCard({ food, showRestaurant = true }: { food: FoodCardData; showRestaurant?: boolean }) {
  const href = `/restaurants/${food.restaurantSlug}/food/${food.slug}`;
  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-18px_rgb(0_0_0/0.35)] active:scale-[0.98] motion-reduce:transform-none">
      <div className="relative">
        <FoodImage
          src={food.imageUrl}
          fallbackSrc={illustrativePhoto(food.name)}
          alt={food.name}
          category={food.categorySlug}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className={`aspect-[4/3] ${food.isAvailable ? "" : "opacity-60 grayscale"}`}
          zoom
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/45 to-transparent"
        />
        {food.isFeatured && (
          <span className="absolute top-2.5 left-2.5 rounded-full bg-background/90 px-2 py-0.5 text-[0.6875rem] font-semibold backdrop-blur">
            Popular
          </span>
        )}
        <span className="absolute bottom-2.5 left-2.5 rounded-full bg-background/95 px-2.5 py-1 text-sm font-semibold text-pepper-strong tabular-nums shadow-sm backdrop-blur">
          {food.isAvailable ? formatNaira(food.priceKobo) : "Sold out"}
          {food.isAvailable && food.compareAtPriceKobo && food.compareAtPriceKobo > food.priceKobo && (
            <s className="ml-1.5 text-xs font-normal text-muted-foreground">{formatNaira(food.compareAtPriceKobo)}</s>
          )}
        </span>
        {food.isAvailable && food.compareAtPriceKobo && food.compareAtPriceKobo > food.priceKobo && (
          <span className="absolute top-2.5 right-2.5 rounded-full bg-pepper px-2 py-0.5 text-[0.6875rem] font-semibold text-white shadow-sm">
            Deal −{Math.round(((food.compareAtPriceKobo - food.priceKobo) / food.compareAtPriceKobo) * 100)}%
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <h3 className="font-sans text-[0.9375rem] leading-snug font-semibold tracking-normal">
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {food.name}
          </Link>
        </h3>
        {showRestaurant && (
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground sm:text-sm">{food.restaurantName}</p>
        )}
        {food.description && (
          <p className="mt-1 line-clamp-2 hidden text-xs text-muted-foreground sm:block">{food.description}</p>
        )}
        <div className="mt-auto flex items-center justify-between pt-3">
          <span className="text-xs text-muted-foreground">{food.portionLabel ?? " "}</span>
          {food.isAvailable && (
            <span
              aria-hidden="true"
              className="flex size-9 items-center justify-center rounded-full bg-pepper text-pepper-foreground shadow-[0_6px_16px_-6px_var(--pepper)] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-90 group-active:scale-95"
            >
              <Plus className="size-4" />
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
