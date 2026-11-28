import Link from "next/link";
import { Bike, Clock } from "lucide-react";
import { DemoBadge } from "@/components/shared/demo-badge";
import { Rating } from "@/components/shared/rating";
import { StatusPill } from "@/components/shared/status-badge";
import { formatNaira } from "@/lib/money";
import type { DeliveryQuote } from "../delivery";
import type { OpenState } from "../hours";
import type { RestaurantCardData } from "../queries";
import { FoodImage } from "./food-image";

type Props = {
  restaurant: RestaurantCardData;
  delivery: DeliveryQuote;
  open: OpenState;
  priority?: boolean;
};

export function RestaurantCard({ restaurant: r, delivery, open, priority }: Props) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md">
      <div className="relative">
        <FoodImage
          src={r.coverUrl}
          alt={r.name}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className={`aspect-[16/9] ${open.open ? "" : "grayscale-[60%]"}`}
          priority={priority}
        />
        <div className="absolute top-3 left-3 flex gap-1.5">
          {r.isFeatured && (
            <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
              Featured
            </span>
          )}
          {r.isDemo && <DemoBadge className="relative z-10" />}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-sans text-base leading-snug font-semibold tracking-normal">
            <Link href={`/restaurants/${r.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
              {r.name}
            </Link>
          </h3>
          <Rating average={r.ratingAvg} count={r.ratingCount} className="shrink-0 pt-0.5" />
        </div>
        <p className="line-clamp-1 text-sm text-muted-foreground">{[...r.cuisineTags, r.area].join(" · ")}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-sm">
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Clock className="size-3.5" aria-hidden="true" />
            {r.prepTimeMin + 10}–{r.prepTimeMin + 25} min
          </span>
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Bike className="size-3.5" aria-hidden="true" />
            {delivery.estimated ? "from " : ""}
            {formatNaira(delivery.feeKobo)}
          </span>
          <StatusPill tone={open.open ? "success" : "neutral"} className="ml-auto">
            {open.open ? "Open" : open.label}
          </StatusPill>
        </div>
      </div>
    </article>
  );
}
