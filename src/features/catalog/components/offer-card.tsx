import Link from "next/link";
import { TicketPercent } from "lucide-react";
import { formatNaira } from "@/lib/money";
import type { OfferData } from "../queries";

function headline(o: OfferData) {
  return o.discountType === "percentage" ? `${o.value / 100}% off` : `${formatNaira(o.value)} off`;
}

/** A real, currently active promo code from the database. */
export function OfferCard({ offer: o }: { offer: OfferData }) {
  const terms = [
    o.maxDiscountKobo && o.discountType === "percentage" ? `Up to ${formatNaira(o.maxDiscountKobo)}` : null,
    o.minOrderKobo ? `Orders from ${formatNaira(o.minOrderKobo)}` : null,
    o.expiresAt
      ? `Ends ${new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", timeZone: "Africa/Lagos" }).format(o.expiresAt)}`
      : null,
  ].filter(Boolean);

  return (
    <article className="flex flex-col rounded-xl border border-dashed border-pepper/50 bg-pepper-soft/60 p-5">
      <div className="flex items-center gap-2 text-pepper-strong">
        <TicketPercent className="size-5" aria-hidden="true" />
        <span className="font-display text-xl font-semibold">{headline(o)}</span>
      </div>
      {o.description && <p className="mt-2 text-sm">{o.description}</p>}
      <p className="mt-1 text-sm text-muted-foreground">
        {o.restaurantName ? (
          <>
            At{" "}
            <Link
              href={`/restaurants/${o.restaurantSlug}`}
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              {o.restaurantName}
            </Link>
          </>
        ) : (
          "At any restaurant"
        )}
        {terms.length > 0 && ` · ${terms.join(" · ")}`}
      </p>
      <p className="mt-4 text-sm">
        Use code <span className="rounded-md bg-card px-2 py-1 font-mono font-semibold tracking-wide">{o.code}</span> at
        checkout
      </p>
    </article>
  );
}
