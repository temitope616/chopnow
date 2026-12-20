import { after } from "next/server";
import { maybeCancelStaleUnpaidOrders } from "@/features/payments/cleanup";
import Link from "next/link";
import { Suspense } from "react";
import { ClipboardList } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { OrderStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ReorderButton } from "@/features/account/components/order-actions";
import { listCustomerOrders } from "@/features/account/server/orders";
import { requireUser } from "@/lib/dal";
import { formatNaira } from "@/lib/money";

export const metadata = { title: "My orders" };
const dateFormat = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeZone: "Africa/Lagos" });

export default function MyOrdersPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
      <Orders />
    </Suspense>
  );
}

async function Orders() {
  const user = await requireUser("/account/orders");
  after(maybeCancelStaleUnpaidOrders);
  const orders = await listCustomerOrders(user.id);
  if (orders.length === 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No orders yet"
        description="Your orders will show here, ready to track or order again."
        action={
          <Button asChild>
            <Link href="/explore">Find something to eat</Link>
          </Button>
        }
      />
    );
  }
  const active = orders.filter((o) => !["delivered", "cancelled"].includes(o.status));
  const past = orders.filter((o) => ["delivered", "cancelled"].includes(o.status));

  const Row = ({ o }: { o: (typeof orders)[number] }) => (
    <li className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/orders/${o.orderNumber}`} className="font-semibold hover:underline">
            {o.restaurantName}
          </Link>
          <OrderStatusBadge status={o.status} />
        </div>
        <p className="mt-1 truncate text-sm text-muted-foreground">
          {o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
        </p>
        <p className="text-xs text-muted-foreground">
          {dateFormat.format(o.createdAt)} · {formatNaira(o.totalKobo)}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button variant="outline" size="sm" asChild>
          <Link href={`/orders/${o.orderNumber}`}>{active.includes(o) ? "Track" : "Details"}</Link>
        </Button>
        {!active.includes(o) && <ReorderButton orderNumber={o.orderNumber} size="sm" />}
      </div>
    </li>
  );

  return (
    <div className="space-y-8">
      {active.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">On the way</h2>
          <ul className="space-y-3">
            {active.map((o) => (
              <Row key={o.id} o={o} />
            ))}
          </ul>
        </section>
      )}
      {past.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Past orders</h2>
          <ul className="space-y-3">
            {past.map((o) => (
              <Row key={o.id} o={o} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
