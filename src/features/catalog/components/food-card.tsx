import Link from "next/link";
import { Plus } from "lucide-react";
import { Price } from "@/components/shared/price";
import type { FoodCardData } from "../queries";
import { FoodImage } from "./food-image";

/** Meal card. Opens the meal page, where options are chosen and it's added to the cart. */
export function FoodCard({ food, showRestaurant = true }: { food: FoodCardData; showRestaurant?: boolean }) {
  const href = `/restaurants/${food.restaurantSlug}/food/${food.slug}`;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md">
      <FoodImage
        src={food.imageUrl}
        alt={food.name}
        category={food.categorySlug}
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        className={`aspect-[4/3] ${food.isAvailable ? "" : "opacity-60"}`}
      />
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <h3 className="font-sans text-[0.9375rem] leading-snug font-semibold tracking-normal">
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {food.name}
          </Link>
        </h3>
        {showRestaurant && (
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground sm:text-sm">{food.restaurantName}</p>
        )}
        {food.portionLabel && <p className="mt-0.5 text-xs text-muted-foreground">{food.portionLabel}</p>}
        <div className="mt-auto flex items-center justify-between pt-3">
          {food.isAvailable ? (
            <Price kobo={food.priceKobo} className="text-pepper-strong" />
          ) : (
            <span className="text-sm text-muted-foreground">Sold out</span>
          )}
          {food.isAvailable && (
            <span
              aria-hidden="true"
              className="flex size-8 items-center justify-center rounded-full bg-pepper text-pepper-foreground transition-transform group-hover:scale-105"
            >
              <Plus className="size-4" />
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
