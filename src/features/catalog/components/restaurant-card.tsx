import Link from "next/link";
import { Bike, Clock } from "lucide-react";
import { DemoBadge } from "@/components/shared/demo-badge";
import { Rating } from "@/components/shared/rating";
import { illustrativeCover } from "@/config/food-photos";
import { formatNaira } from "@/lib/money";
import type { DeliveryQuote } from "../delivery";
import type { OpenState } from "../hours";
import type { RestaurantCardData } from "../queries";
import { FoodImage } from "./food-image";

type Props = { restaurant: RestaurantCardData; delivery: DeliveryQuote; open: OpenState; priority?: boolean };

/** Restaurant card: cover photo with overlay, live open status, real delivery fee and time. */
export function RestaurantCard({ restaurant: r, delivery, open, priority }: Props) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_45px_-20px_rgb(0_0_0/0.4)] active:scale-[0.985] motion-reduce:transform-none">
      <div className="relative">
        <FoodImage
          src={r.coverUrl}
          fallbackSrc={illustrativeCover(r.name, r.cuisineTags)}
          alt={r.name}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className={`aspect-[16/9] ${open.open ? "" : "grayscale-[70%]"}`}
          priority={priority}
          zoom
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {r.isFeatured && (
            <span className="rounded-full bg-pepper px-2.5 py-0.5 text-xs font-semibold text-pepper-foreground shadow">
              Featured
            </span>
          )}
          {r.isDemo && <DemoBadge className="relative z-10 border-white/40 bg-black/35 text-white backdrop-blur" />}
        </div>
        <span
          className={`absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold backdrop-blur ${open.open ? "bg-emerald-500/90 text-white" : "bg-black/55 text-white"}`}
        >
          <span
            className={`size-1.5 rounded-full bg-current ${open.open ? "animate-pulse motion-reduce:animate-none" : ""}`}
            aria-hidden="true"
          />
          {open.open ? "Open" : open.label}
        </span>
        <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 text-white">
          <h3 className="font-display text-xl leading-tight font-semibold drop-shadow">
            <Link href={`/restaurants/${r.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
              {r.name}
            </Link>
          </h3>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="line-clamp-1 text-sm text-muted-foreground">{[...r.cuisineTags, r.area].join(" · ")}</p>
          <Rating average={r.ratingAvg} count={r.ratingCount} className="shrink-0" />
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-muted-foreground">
            <Clock className="size-3.5" aria-hidden="true" />
            {r.prepTimeMin + 10}–{r.prepTimeMin + 25} min
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-muted-foreground">
            <Bike className="size-3.5" aria-hidden="true" />
            {delivery.estimated ? "from " : ""}
            {formatNaira(delivery.feeKobo)}
          </span>
        </div>
      </div>
    </article>
  );
}
