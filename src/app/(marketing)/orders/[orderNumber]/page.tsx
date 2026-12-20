import { after } from "next/server";
import { maybeCancelStaleUnpaidOrders } from "@/features/payments/cleanup";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Phone, Star } from "lucide-react";
import { Container } from "@/components/layout/container";
import { OrderStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CancelOrderButton,
  PayNowButton,
  ReorderButton,
  ReviewForm,
} from "@/features/account/components/order-actions";
import { PlacedCelebration } from "@/features/account/components/placed-celebration";
import { OrderTracker } from "@/features/account/components/order-tracker";
import { getCustomerOrder } from "@/features/account/server/orders";
import { AutoRefresh } from "@/features/vendor/components/vendor-controls";
import { PullToRefresh } from "@/components/fx/pull-to-refresh";
import { requireUser } from "@/lib/dal";
import { formatNaira } from "@/lib/money";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

const dateFormat = new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Lagos",
});

export default function OrderPage({ params }: PageProps<"/orders/[orderNumber]">) {
  return (
    <Container className="max-w-4xl py-8 sm:py-10">
      <Suspense fallback={<Skeleton className="h-[32rem] rounded-xl" />}>
        <OrderContent params={params} />
      </Suspense>
    </Container>
  );
}

async function OrderContent({ params }: { params: PageProps<"/orders/[orderNumber]">["params"] }) {
  const { orderNumber } = await params;
  const user = await requireUser(`/orders/${orderNumber}`);
  const order = await getCustomerOrder(user.id, orderNumber.slice(0, 40));
  if (!order) notFound();
  if (order.status === "pending_payment") after(maybeCancelStaleUnpaidOrders);
  const live = !["delivered", "cancelled"].includes(order.status);
  const a = order.address;

  return (
    <>
      {live && <AutoRefresh seconds={15} />}
      <PullToRefresh />
      <Suspense fallback={null}>
        <PlacedCelebration />
      </Suspense>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-sm text-muted-foreground">{order.orderNumber}</p>
          <h1 className="text-3xl font-semibold">
            {order.status === "delivered"
              ? "Enjoy your meal!"
              : order.status === "cancelled"
                ? "Order cancelled"
                : order.status === "pending_payment"
                  ? "Almost there: payment needed"
                  : "Thanks! Your order is in."}
          </h1>
          <p className="mt-1 text-muted-foreground">
            From{" "}
            <Link
              href={`/restaurants/${order.restaurant.slug}`}
              className="font-medium text-foreground hover:underline"
            >
              {order.restaurant.name}
            </Link>{" "}
            · {dateFormat.format(order.createdAt)}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          {order.status === "pending_payment" && (
            <section className="rounded-xl border border-warning/40 bg-warning-soft p-5">
              <h2 className="font-sans text-base font-semibold tracking-normal">
                We haven&apos;t received your payment yet
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                The restaurant starts cooking once Paystack confirms your payment. If you already paid, this page will
                update by itself in a few seconds. Unpaid orders are cancelled automatically after 30 minutes.
              </p>
              <div className="mt-4">
                <PayNowButton orderNumber={order.orderNumber} />
              </div>
            </section>
          )}
          {order.status === "cancelled" ? (
            <section className="rounded-xl border bg-card p-5">
              <p className="text-sm">
                This order was cancelled.{order.cancelReason && ` Reason: ${order.cancelReason}`}
              </p>
            </section>
          ) : (
            <section className="rounded-xl border bg-card p-5" aria-live="polite">
              <h2 className="mb-5 font-sans text-base font-semibold tracking-normal">Order progress</h2>
              <OrderTracker status={order.status} history={order.history} />
              {live && <p className="mt-5 text-xs text-muted-foreground">This page updates by itself.</p>}
            </section>
          )}

          {order.delivery && live && (
            <section className="flex items-center justify-between rounded-xl border bg-card p-5">
              <div>
                <p className="text-sm text-muted-foreground">Your rider</p>
                <p className="font-medium">{order.delivery.rider.user.name}</p>
              </div>
              {order.delivery.rider.user.phone && (
                <Button variant="outline" asChild>
                  <a href={`tel:${order.delivery.rider.user.phone}`}>
                    <Phone data-icon="inline-start" /> Call
                  </a>
                </Button>
              )}
            </section>
          )}

          {order.status === "delivered" &&
            (order.review ? (
              <section className="rounded-xl border bg-card p-5">
                <p className="flex items-center gap-1 text-sm font-medium">
                  You rated this order {order.review.rating}{" "}
                  <Star className="size-4 fill-pepper text-pepper" aria-hidden="true" />
                </p>
                {order.review.comment && <p className="mt-1 text-sm text-muted-foreground">“{order.review.comment}”</p>}
              </section>
            ) : (
              <ReviewForm orderNumber={order.orderNumber} restaurantName={order.restaurant.name} />
            ))}

          <div className="flex flex-wrap gap-2">
            <ReorderButton orderNumber={order.orderNumber} />
            {(order.status === "placed" || order.status === "pending_payment") && (
              <CancelOrderButton orderNumber={order.orderNumber} />
            )}
            <Button variant="outline" asChild>
              <Link href="/account/orders">All my orders</Link>
            </Button>
          </div>
        </div>

        <aside className="space-y-4">
          <section className="rounded-xl border bg-card p-5">
            <h2 className="mb-3 font-sans text-base font-semibold tracking-normal">Receipt</h2>
            <ul className="space-y-2 text-sm">
              {order.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-3">
                  <span>
                    {i.quantity} × {i.nameSnapshot}
                    {i.optionsSnapshot.length > 0 && (
                      <span className="block text-xs text-muted-foreground">
                        {i.optionsSnapshot.map((o) => o.name).join(", ")}
                      </span>
                    )}
                  </span>
                  <span className="tabular-nums">{formatNaira(i.lineTotalKobo)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 border-t pt-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Food</dt>
                <dd className="tabular-nums">{formatNaira(order.subtotalKobo)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Delivery</dt>
                <dd className="tabular-nums">{formatNaira(order.deliveryFeeKobo)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Service fee</dt>
                <dd className="tabular-nums">{formatNaira(order.serviceFeeKobo)}</dd>
              </div>
              {order.discountKobo > 0 && (
                <div className="flex justify-between text-success">
                  <dt>Discount</dt>
                  <dd className="tabular-nums">−{formatNaira(order.discountKobo)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t pt-2 font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatNaira(order.totalKobo)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">
              {order.paymentMethod === "cash_on_delivery"
                ? order.isPaid
                  ? "Paid in cash"
                  : "Pay in cash when it arrives"
                : order.isPaid
                  ? "Paid online"
                  : "Awaiting payment"}
            </p>
          </section>
          <section className="rounded-xl border bg-card p-5 text-sm">
            <h2 className="mb-2 font-sans text-base font-semibold tracking-normal">Delivering to</h2>
            <p>
              {a.fullName} · {a.phone}
            </p>
            <p className="text-muted-foreground">
              {a.street}, {a.area}, {a.city}
            </p>
            {a.directions && <p className="text-muted-foreground">{a.directions}</p>}
          </section>
        </aside>
      </div>
    </>
  );
}
