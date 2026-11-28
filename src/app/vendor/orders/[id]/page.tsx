import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { OrderStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/features/admin/components/list-tools";
import { ORDER_STATUS_LABELS } from "@/features/orders/transitions";
import { OrderCard } from "@/features/vendor/components/order-card";
import { vendorPage } from "@/features/vendor/server/page";
import { getVendorOrder } from "@/features/vendor/server/queries";
import { formatNaira } from "@/lib/money";

export const metadata = { title: "Order" };

export default async function VendorOrderPage({ params }: PageProps<"/vendor/orders/[id]">) {
  const ctx = await vendorPage();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const order = await getVendorOrder(ctx.restaurant.id, id);
  if (!order) notFound();

  const active = ["placed", "confirmed", "preparing", "ready_for_pickup", "rider_assigned"].includes(order.status);

  return (
    <div className="max-w-3xl">
      <DashboardPageHeader
        title={`Order ${order.orderNumber}`}
        description={`Placed ${formatDate(order.createdAt, true)} by ${order.customer.name.split(" ")[0]}`}
        actions={
          <Button variant="outline" asChild>
            <Link href="/vendor/orders">Back to orders</Link>
          </Button>
        }
      />

      {active ? (
        <div className="mb-6">
          <OrderCard
            order={{
              id: order.id,
              orderNumber: order.orderNumber,
              status: order.status,
              totalKobo: order.totalKobo,
              subtotalKobo: order.subtotalKobo,
              restaurantEarningKobo: order.restaurantEarningKobo,
              paymentMethod: order.paymentMethod,
              notes: order.notes,
              createdAt: order.createdAt,
              customerName: order.customer.name,
              items: order.items.map((i) => ({
                orderId: order.id,
                name: i.nameSnapshot,
                quantity: i.quantity,
                options: i.optionsSnapshot,
                note: i.note,
              })),
            }}
          />
        </div>
      ) : (
        <section className="mb-6 rounded-xl border bg-card p-5">
          <OrderStatusBadge status={order.status} />
          {order.cancelReason && <p className="mt-2 text-sm text-destructive">Reason: {order.cancelReason}</p>}
          <ul className="mt-4 divide-y text-sm">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between py-2">
                <span>
                  {i.quantity} × {i.nameSnapshot}
                  {i.optionsSnapshot.length > 0 && (
                    <span className="text-muted-foreground"> · {i.optionsSnapshot.map((o) => o.name).join(", ")}</span>
                  )}
                </span>
                <span className="tabular-nums">{formatNaira(i.lineTotalKobo)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-3 font-sans text-base font-semibold tracking-normal">Money</h2>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Food total</dt>
              <dd className="tabular-nums">{formatNaira(order.subtotalKobo)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">ChopNow commission ({order.commissionRateBps / 100}%)</dt>
              <dd className="tabular-nums">−{formatNaira(order.commissionKobo)}</dd>
            </div>
            <div className="flex justify-between border-t pt-2 font-semibold">
              <dt>You earn</dt>
              <dd className="tabular-nums">{formatNaira(order.restaurantEarningKobo)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">Delivery and service fees go to ChopNow and the rider.</p>
        </section>
        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-3 font-sans text-base font-semibold tracking-normal">Timeline</h2>
          <ol className="space-y-1.5 text-sm">
            {order.history.map((h) => (
              <li key={h.id} className="flex justify-between gap-3">
                <span>{ORDER_STATUS_LABELS[h.toStatus]}</span>
                <span className="text-xs whitespace-nowrap text-muted-foreground">{formatDate(h.createdAt, true)}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
