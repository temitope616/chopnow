"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { AlertTriangle, Banknote, CreditCard, MapPin, Plus, ShoppingBag, TicketPercent } from "lucide-react";
import { toast } from "sonner";
import { getCheckoutQuote, placeOrderAction } from "@/app/(marketing)/checkout/actions";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { AddressForm } from "@/features/account/components/address-form";
import { useCartStore } from "@/features/cart/store";
import type { CheckoutQuote } from "@/features/checkout/server/checkout";
import { useHydrated } from "@/hooks/use-hydrated";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";

type Address = {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  area: string;
  city: string;
  street: string;
  directions: string | null;
  isDefault: boolean;
};

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-4 sm:p-5">
      <h2 className="mb-4 flex items-center gap-2 font-sans text-base font-semibold tracking-normal">
        <span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
          {n}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function CheckoutView({
  addresses,
  areas,
  paystackEnabled = false,
}: {
  addresses: Address[];
  areas: { city: string; area: string }[];
  paystackEnabled?: boolean;
}) {
  const router = useRouter();
  const hydrated = useHydrated();
  const lines = useCartStore((s) => s.lines);
  const clear = useCartStore((s) => s.clear);
  const [addressId, setAddressId] = useState<string | null>(
    addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? null,
  );
  const [adding, setAdding] = useState(addresses.length === 0);
  const [promoInput, setPromoInput] = useState("");
  const [promoCode, setPromoCode] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [loading, startQuote] = useTransition();
  const [placing, startPlace] = useTransition();
  const [usePoints, setUsePoints] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash_on_delivery" | "paystack">("cash_on_delivery");

  // A newly saved address arrives via router.refresh(): select it.
  const [knownIds, setKnownIds] = useState(addresses.map((a) => a.id));
  if (addresses.length !== knownIds.length) {
    const fresh = addresses.find((a) => !knownIds.includes(a.id));
    setKnownIds(addresses.map((a) => a.id));
    if (fresh) setAddressId(fresh.id);
    if (!addresses.some((a) => a.id === addressId)) setAddressId(addresses[0]?.id ?? null);
  }

  const payload = {
    lines: lines.map(({ foodItemId, quantity, optionIds, note }) => ({ foodItemId, quantity, optionIds, note })),
    addressId,
    promoCode,
    notes,
    paymentMethod,
    usePoints,
  };

  useEffect(() => {
    if (!hydrated || lines.length === 0) return;
    startQuote(async () => setQuote(await getCheckoutQuote({ ...payload, notes: null })));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-quote when these inputs change
  }, [hydrated, lines, addressId, promoCode, usePoints]);

  useEffect(() => {
    if (quote?.promo && "error" in quote.promo) toast.error(quote.promo.error);
  }, [quote?.promo]);

  if (!hydrated) return <Skeleton className="h-96 rounded-xl" />;
  if (lines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        description="Add a meal to your cart, then come back here to order."
        action={
          <Button asChild>
            <Link href="/explore">Explore food</Link>
          </Button>
        }
      />
    );
  }

  const t = quote?.totals;
  const canPlace = Boolean(quote?.ok && (paymentMethod === "paystack" || quote.codAllowed) && addressId && !placing);

  function place() {
    startPlace(async () => {
      const res = await placeOrderAction(payload);
      if (res.ok) {
        clear();
        if (res.redirectUrl) {
          toast.success("Taking you to Paystack to pay…");
          window.location.href = res.redirectUrl;
          return;
        }
        toast.success("Order placed!");
        router.replace(`/orders/${res.orderNumber}?placed=1`);
      } else {
        res.problems.forEach((p) => toast.error(p));
      }
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_24rem] lg:items-start">
      <div className="space-y-4">
        <Step n={1} title="Delivery address">
          {addresses.length > 0 && (
            <div className="grid gap-2" role="radiogroup" aria-label="Delivery address">
              {addresses.map((a) => (
                <label
                  key={a.id}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
                    addressId === a.id ? "border-primary bg-forest-soft" : "hover:bg-muted/60",
                  )}
                >
                  <input
                    type="radio"
                    name="address"
                    checked={addressId === a.id}
                    onChange={() => setAddressId(a.id)}
                    className="mt-1 size-4 accent-[var(--primary)]"
                  />
                  <span className="min-w-0 text-sm">
                    <span className="flex items-center gap-2 font-medium">
                      <MapPin className="size-4 text-pepper" aria-hidden="true" /> {a.label}
                    </span>
                    <span className="block text-muted-foreground">
                      {a.street}, {a.area}, {a.city}
                    </span>
                    <span className="block text-muted-foreground">
                      {a.fullName} · {a.phone}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          )}
          {adding ? (
            <div className={cn(addresses.length > 0 && "mt-4 border-t pt-4")}>
              <AddressForm
                areas={areas}
                values={{ isDefault: addresses.length === 0 }}
                onSaved={() => setAdding(false)}
                submitLabel="Save and use this address"
              />
            </div>
          ) : (
            <Button variant="ghost" size="sm" className="mt-3" onClick={() => setAdding(true)}>
              <Plus data-icon="inline-start" /> Add a new address
            </Button>
          )}
        </Step>

        <Step n={2} title="Payment">
          <div className="grid gap-2">
            <label
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors",
                paymentMethod === "cash_on_delivery" ? "border-primary bg-forest-soft" : "hover:bg-muted/60",
              )}
            >
              <input
                type="radio"
                name="payment"
                checked={paymentMethod === "cash_on_delivery"}
                onChange={() => setPaymentMethod("cash_on_delivery")}
                className="size-4 accent-[var(--primary)]"
              />
              <Banknote className="size-5 text-primary" aria-hidden="true" />
              <span>
                <span className="block font-medium">Cash on delivery</span>
                <span className="block text-muted-foreground">
                  Pay the rider in cash or by transfer when your food arrives.
                </span>
              </span>
            </label>
            {paystackEnabled ? (
              <label
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors",
                  paymentMethod === "paystack" ? "border-primary bg-forest-soft" : "hover:bg-muted/60",
                )}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === "paystack"}
                  onChange={() => setPaymentMethod("paystack")}
                  className="size-4 accent-[var(--primary)]"
                />
                <CreditCard className="size-5 text-primary" aria-hidden="true" />
                <span>
                  <span className="block font-medium">Card, bank transfer or USSD</span>
                  <span className="block text-muted-foreground">Pay securely online with Paystack.</span>
                </span>
              </label>
            ) : (
              <div
                className="flex items-center gap-3 rounded-lg border border-dashed p-3 text-sm text-muted-foreground"
                aria-disabled="true"
              >
                <CreditCard className="size-5" aria-hidden="true" />
                Card, transfer and USSD with Paystack: coming soon
              </div>
            )}
          </div>
          {quote && !quote.codAllowed && paymentMethod === "cash_on_delivery" && t && (
            <p className="mt-3 rounded-lg bg-warning-soft p-3 text-sm text-warning">
              Cash on delivery is available for orders up to {formatNaira(quote.codLimitKobo)}.
            </p>
          )}
        </Step>

        <Step n={3} title="Anything else?">
          <label htmlFor="order-notes" className="text-sm font-medium">
            Note for the restaurant <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Textarea
            id="order-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={300}
            rows={2}
            className="mt-1.5"
            placeholder="e.g. Please add extra pepper sauce"
          />
        </Step>
      </div>

      <aside className="rounded-xl border bg-card p-5 lg:sticky lg:top-24" aria-busy={loading}>
        <h2 className="font-sans text-base font-semibold tracking-normal">
          Order summary
          {quote?.restaurant && (
            <span className="block text-sm font-normal text-muted-foreground">from {quote.restaurant.name}</span>
          )}
        </h2>

        {!quote ? (
          <div className="mt-4 space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : (
          <>
            <ul className="mt-4 space-y-2 text-sm">
              {quote.lines.map((l, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span className={cn(!l.ok && "text-destructive")}>
                    {l.ok ? `${l.quantity} × ${l.name}` : `${l.name ?? "Meal"}: ${l.reason}`}
                    {l.ok && l.options.length > 0 && (
                      <span className="block text-xs text-muted-foreground">
                        {l.options.map((o) => o.name).join(", ")}
                      </span>
                    )}
                  </span>
                  {l.ok && <span className="shrink-0 tabular-nums">{formatNaira(l.lineTotalKobo)}</span>}
                </li>
              ))}
            </ul>

            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setPromoCode(promoInput.trim().toUpperCase() || null);
              }}
            >
              <div className="relative flex-1">
                <TicketPercent
                  className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Promo code"
                  aria-label="Promo code"
                  className="h-10 pl-9 uppercase"
                />
              </div>
              <Button type="submit" variant="secondary" size="default">
                Apply
              </Button>
            </form>
            {quote.promo && "discountKobo" in quote.promo && (
              <p className="mt-2 flex items-center justify-between text-sm text-success">
                {quote.promo.code} applied
                <button
                  type="button"
                  className="text-xs text-muted-foreground underline"
                  onClick={() => {
                    setPromoCode(null);
                    setPromoInput("");
                  }}
                >
                  Remove
                </button>
              </p>
            )}

            {quote.points.balance > 0 && (
              <label
                className={cn(
                  "mt-4 flex items-start gap-3 rounded-lg border p-3 text-sm",
                  quote.points.usable > 0 ? "cursor-pointer" : "opacity-70",
                )}
              >
                <input
                  type="checkbox"
                  checked={usePoints && quote.points.usable > 0}
                  disabled={quote.points.usable === 0}
                  onChange={(e) => setUsePoints(e.target.checked)}
                  className="mt-0.5 size-4 accent-[var(--primary)]"
                />
                <span>
                  <span className="block font-medium">
                    Use my ChopPoints ({quote.points.balance.toLocaleString("en-NG")} points)
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {quote.points.usable > 0
                      ? `Save ${formatNaira(quote.points.usable * 100)} on this order.`
                      : "You can use points once you have 100 or more."}
                  </span>
                </span>
              </label>
            )}

            {t && (
              <dl className="mt-4 space-y-2 border-t pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Food</dt>
                  <dd className="tabular-nums">{formatNaira(t.subtotalKobo)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">
                    Delivery
                    {quote.deliveryEstimated && <span className="block text-xs">Add an address for the exact fee</span>}
                  </dt>
                  <dd className="tabular-nums">{formatNaira(t.deliveryFeeKobo)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Service fee</dt>
                  <dd className="tabular-nums">{formatNaira(t.serviceFeeKobo)}</dd>
                </div>
                {t.discountKobo > 0 && (
                  <div className="flex justify-between text-success">
                    <dt>Discount</dt>
                    <dd className="tabular-nums">−{formatNaira(t.discountKobo)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t pt-3 text-base font-semibold">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{formatNaira(t.totalKobo)}</dd>
                </div>
              </dl>
            )}

            {quote.problems.length > 0 && (
              <ul className="mt-4 space-y-1 rounded-lg bg-danger-soft p-3 text-sm text-destructive">
                {quote.problems.map((p) => (
                  <li key={p} className="flex gap-2">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {p}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        <Button className="mt-5 w-full" size="lg" variant="pepper" disabled={!canPlace} onClick={place}>
          {placing && <Spinner />}
          {!addressId
            ? "Add an address to continue"
            : placing
              ? "Placing your order…"
              : t
                ? `${paymentMethod === "paystack" ? "Pay" : "Place order"} · ${formatNaira(t.totalKobo)}`
                : "Place order"}
        </Button>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          {paymentMethod === "paystack"
            ? "You'll be taken to Paystack to pay securely."
            : `You'll pay ${t ? formatNaira(t.totalKobo) : ""} in cash when your food arrives.`}
        </p>
      </aside>
    </div>
  );
}
