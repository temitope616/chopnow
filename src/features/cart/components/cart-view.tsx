"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { AlertTriangle, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useHydrated } from "@/hooks/use-hydrated";
import { formatNaira } from "@/lib/money";
import { illustrativePhoto } from "@/config/food-photos";
import { FoodImage } from "@/features/catalog/components/food-image";
import { priceGuestCart, type PricedCart } from "../actions";
import { MAX_QUANTITY } from "../pricing";
import { useCartStore } from "../store";

export function CartView() {
  const hydrated = useHydrated();
  const lines = useCartStore((s) => s.lines);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const remove = useCartStore((s) => s.remove);
  const clear = useCartStore((s) => s.clear);
  const [cart, setCart] = useState<PricedCart | null>(null);
  const [pending, startTransition] = useTransition();

  // Re-price on the server whenever the cart changes.
  useEffect(() => {
    if (!hydrated) return;
    startTransition(async () => setCart(await priceGuestCart(lines)));
  }, [hydrated, lines]);

  if (!hydrated || (lines.length > 0 && !cart)) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading your cart">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        description="Add a meal from any restaurant to get started."
        action={
          <Button asChild>
            <Link href="/explore">Explore food</Link>
          </Button>
        }
      />
    );
  }

  const c = cart!;
  const total = c.subtotalKobo + c.deliveryFeeKobo + c.serviceFeeKobo;
  const problems = c.lines.filter((l) => !l.ok);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
      <section aria-label="Items" className="space-y-3">
        {c.restaurant && (
          <p className="text-sm text-muted-foreground">
            From{" "}
            <Link href={`/restaurants/${c.restaurant.slug}`} className="font-medium text-foreground hover:underline">
              {c.restaurant.name}
            </Link>
          </p>
        )}
        {c.lines.map((l) => {
          const stored = lines.find((s) => s.key === l.key);
          if (!stored) return null;
          return (
            <article
              key={l.key}
              className="animate-in rounded-2xl border bg-card p-4 duration-300 fade-in slide-in-from-bottom-2"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="relative size-16 shrink-0 overflow-hidden rounded-xl">
                  <FoodImage
                    src={l.imageUrl ?? null}
                    fallbackSrc={illustrativePhoto(l.name)}
                    alt={l.name ?? "Meal"}
                    sizes="64px"
                    className="size-full"
                  />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-sans text-base font-semibold tracking-normal">
                    {l.slug ? (
                      <Link href={l.slug} className="hover:underline">
                        {l.name ?? "Meal"}
                      </Link>
                    ) : (
                      (l.name ?? "Meal no longer available")
                    )}
                  </h2>
                  {l.ok && l.options.length > 0 && (
                    <p className="mt-0.5 text-sm text-muted-foreground">{l.options.map((o) => o.name).join(", ")}</p>
                  )}
                  {stored.note && <p className="mt-0.5 text-sm text-muted-foreground">Note: {stored.note}</p>}
                  {!l.ok && (
                    <p className="mt-1 flex items-center gap-1 text-sm text-destructive">
                      <AlertTriangle className="size-4" aria-hidden="true" /> {l.reason}
                    </p>
                  )}
                </div>
                {l.ok && <span className="shrink-0 font-semibold tabular-nums">{formatNaira(l.lineTotalKobo)}</span>}
              </div>
              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center rounded-full border">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="rounded-full"
                    aria-label="Decrease quantity"
                    disabled={stored.quantity <= 1}
                    onClick={() => setQuantity(l.key, stored.quantity - 1)}
                  >
                    <Minus />
                  </Button>
                  <span className="w-8 text-center text-sm font-medium tabular-nums">{stored.quantity}</span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="rounded-full"
                    aria-label="Increase quantity"
                    disabled={stored.quantity >= MAX_QUANTITY}
                    onClick={() => setQuantity(l.key, stored.quantity + 1)}
                  >
                    <Plus />
                  </Button>
                </div>
                <Button variant="ghost" size="sm" onClick={() => remove(l.key)}>
                  <Trash2 data-icon="inline-start" /> Remove
                </Button>
              </div>
            </article>
          );
        })}
        <Button variant="ghost" size="sm" onClick={clear} className="text-muted-foreground">
          Clear cart
        </Button>
      </section>

      <aside className="rounded-xl border bg-card p-5 lg:sticky lg:top-24" aria-busy={pending}>
        <h2 className="font-sans text-base font-semibold tracking-normal">Order summary</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="tabular-nums">{formatNaira(c.subtotalKobo)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">
              Delivery{c.area ? ` to ${c.area}` : ""}
              {c.deliveryEstimated && <span className="block text-xs">Estimate: pick your area at the top</span>}
            </dt>
            <dd className="tabular-nums">{formatNaira(c.deliveryFeeKobo)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Service fee</dt>
            <dd className="tabular-nums">{formatNaira(c.serviceFeeKobo)}</dd>
          </div>
          <div className="flex justify-between border-t pt-3 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatNaira(total)}</dd>
          </div>
        </dl>
        {problems.length > 0 && (
          <p className="mt-4 rounded-lg bg-danger-soft p-3 text-sm text-destructive">
            Fix or remove the items marked above to continue.
          </p>
        )}
        {problems.length > 0 ? (
          <Button className="mt-5 w-full" size="lg" variant="pepper" disabled>
            Go to checkout
          </Button>
        ) : (
          <Button className="mt-5 w-full" size="lg" variant="pepper" asChild>
            <Link href="/checkout">Go to checkout</Link>
          </Button>
        )}
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Pay with cash on delivery. Card payments coming soon.
        </p>
      </aside>
    </div>
  );
}
