import { asc, desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { OrderStatusBadge } from "@/components/shared/status-badge";
import { db, schema } from "@/db";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { formatDate } from "@/features/admin/components/list-tools";
import { canTransition, nextStatus, ORDER_STATUS_LABELS } from "@/features/orders/transitions";
import { requireAdmin } from "@/lib/dal";
import { formatNaira } from "@/lib/money";
import { changeOrderStatus } from "../actions";
import { AssignRiderForm } from "./assign-rider-form";

export const metadata = { title: "Order" };

const { orders, orderStatusHistory, payments, deliveryRiders, user } = schema;

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-5">
      <h2 className="mb-3 font-sans text-base font-semibold tracking-normal">{title}</h2>
      {children}
    </section>
  );
}

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const order = await db.query.orders.findFirst({
    where: eq(orders.id, id),
    with: {
      customer: { columns: { name: true, email: true, phone: true } },
      restaurant: { columns: { name: true, area: true, street: true, phone: true } },
      items: true,
      delivery: { with: { rider: { with: { user: { columns: { name: true, phone: true } } } } } },
    },
  });
  if (!order) notFound();

  const [history, paymentRows, riders] = await Promise.all([
    db
      .select()
      .from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, id))
      .orderBy(asc(orderStatusHistory.createdAt)),
    db.select().from(payments).where(eq(payments.orderId, id)).orderBy(desc(payments.createdAt)),
    db
      .select({ id: deliveryRiders.id, name: user.name, available: deliveryRiders.isAvailable })
      .from(deliveryRiders)
      .innerJoin(user, eq(user.id, deliveryRiders.userId))
      .where(eq(deliveryRiders.status, "approved"))
      .orderBy(asc(user.name)),
  ]);

  const next = nextStatus(order.status);
  const canAdvance = next && next !== "rider_assigned" && canTransition(order.status, next, "admin");
  const canCancel = canTransition(order.status, "cancelled", "admin");
  const a = order.address;

  return (
    <div className="max-w-4xl">
      <DashboardPageHeader
        title={`Order ${order.orderNumber}`}
        description={`Placed ${formatDate(order.createdAt, true)}`}
      />

      <section className="mb-6 flex flex-col gap-3 rounded-xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <span className="text-sm text-muted-foreground">
            {order.paymentMethod === "paystack" ? "Paystack" : "Cash on delivery"} ·{" "}
            {order.isPaid ? "Paid" : "Not paid"}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {canAdvance && (
            <ConfirmAction
              action={changeOrderStatus}
              fields={{ id, to: next }}
              label={`Mark ${ORDER_STATUS_LABELS[next].toLowerCase()}`}
              variant="default"
              title={`Move to "${ORDER_STATUS_LABELS[next]}"?`}
              description="The customer is notified of the change."
              confirmLabel="Update status"
            />
          )}
          {canCancel && (
            <ConfirmAction
              action={changeOrderStatus}
              fields={{ id, to: "cancelled" }}
              label="Cancel order"
              title={`Cancel order ${order.orderNumber}?`}
              description={
                order.isPaid
                  ? "This order was paid online. Record the refund under Payments after cancelling."
                  : "The customer and restaurant are notified."
              }
              reason={{ label: "Reason (shown to the customer)", required: true }}
              confirmLabel="Cancel order"
              destructive
            />
          )}
        </div>
      </section>
      {order.cancelReason && <p className="-mt-3 mb-6 text-sm text-destructive">Cancelled: {order.cancelReason}</p>}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card title="Items">
            <ul className="divide-y">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-4 py-2 text-sm">
                  <span>
                    {item.quantity} × {item.nameSnapshot}
                    {item.optionsSnapshot.length > 0 && (
                      <span className="block text-xs text-muted-foreground">
                        {item.optionsSnapshot.map((o) => o.name).join(", ")}
                      </span>
                    )}
                    {item.note && <span className="block text-xs text-muted-foreground">Note: {item.note}</span>}
                  </span>
                  <span className="tabular-nums">{formatNaira(item.lineTotalKobo)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t pt-3 text-sm">
              {[
                ["Subtotal", order.subtotalKobo],
                ["Delivery fee", order.deliveryFeeKobo],
                ["Service fee", order.serviceFeeKobo],
                ["Discount", -order.discountKobo],
              ].map(([label, kobo]) => (
                <div key={label as string} className="flex justify-between">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="tabular-nums">{formatNaira(kobo as number)}</dd>
                </div>
              ))}
              <div className="flex justify-between font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatNaira(order.totalKobo)}</dd>
              </div>
              <div className="flex justify-between pt-2 text-xs text-muted-foreground">
                <dt>Commission ({order.commissionRateBps / 100}%) · restaurant earns</dt>
                <dd className="tabular-nums">
                  {formatNaira(order.commissionKobo)} · {formatNaira(order.restaurantEarningKobo)}
                </dd>
              </div>
            </dl>
          </Card>

          <Card title="Status history">
            <ol className="space-y-2 text-sm">
              {history.length === 0 && <li className="text-muted-foreground">No changes recorded yet.</li>}
              {history.map((h) => (
                <li key={h.id} className="flex justify-between gap-4">
                  <span>
                    {ORDER_STATUS_LABELS[h.toStatus]}
                    {h.reason && <span className="block text-xs text-muted-foreground">{h.reason}</span>}
                  </span>
                  <span className="text-xs whitespace-nowrap text-muted-foreground">
                    {formatDate(h.createdAt, true)}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Customer">
            <p className="text-sm font-medium">{order.customer.name}</p>
            <p className="text-sm text-muted-foreground">{order.customer.email}</p>
            <p className="mt-3 text-sm">
              {a.fullName} · {a.phone}
              <br />
              {a.street}, {a.area}, {a.city}
              {a.directions && <span className="block text-muted-foreground">{a.directions}</span>}
            </p>
            {order.notes && <p className="mt-2 text-sm text-muted-foreground">Order note: {order.notes}</p>}
          </Card>
          <Card title="Restaurant">
            <p className="text-sm font-medium">{order.restaurant.name}</p>
            <p className="text-sm text-muted-foreground">
              {order.restaurant.street}, {order.restaurant.area}
            </p>
          </Card>
          <Card title="Delivery">
            {order.delivery && (
              <p className="mb-3 text-sm">
                {order.delivery.rider.user.name} · {order.delivery.status.replace("_", " ")}
              </p>
            )}
            {order.status === "ready_for_pickup" || order.status === "rider_assigned" ? (
              <AssignRiderForm
                orderId={id}
                currentRiderId={order.delivery?.riderId}
                riders={riders.map((r) => ({ value: r.id, label: `${r.name}${r.available ? "" : " (offline)"}` }))}
              />
            ) : (
              !order.delivery && (
                <p className="text-sm text-muted-foreground">
                  A rider can be assigned once the food is ready for pickup.
                </p>
              )
            )}
          </Card>
          <Card title="Payments">
            {paymentRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {order.paymentMethod === "cash_on_delivery" ? "Cash on delivery." : "No payment attempts yet."}
              </p>
            ) : (
              <ul className="space-y-2 text-sm">
                {paymentRows.map((p) => (
                  <li key={p.id} className="flex justify-between gap-2">
                    <span className="font-mono text-xs">{p.reference}</span>
                    <span>
                      {formatNaira(p.amountKobo)} · {p.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
