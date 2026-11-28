"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { OrderStatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { advanceOrder, rejectOrder } from "@/app/vendor/actions";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { formatNaira } from "@/lib/money";
import type { BoardOrder } from "../server/queries";

const NEXT: Partial<
  Record<BoardOrder["status"], { to: "confirmed" | "preparing" | "ready_for_pickup"; label: string }>
> = {
  placed: { to: "confirmed", label: "Accept order" },
  confirmed: { to: "preparing", label: "Start preparing" },
  preparing: { to: "ready_for_pickup", label: "Ready for pickup" },
};

const timeFormat = new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

export function OrderCard({ order }: { order: BoardOrder }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const next = NEXT[order.status];

  function advance() {
    if (!next) return;
    const fd = new FormData();
    fd.set("id", order.id);
    fd.set("to", next.to);
    start(async () => {
      const res = await advanceOrder(null, fd);
      if (res.ok) toast.success(res.message ?? "Updated");
      else toast.error(res.error);
      router.refresh();
    });
  }

  return (
    <article className="flex flex-col rounded-xl border bg-card p-4">
      <header className="flex items-start justify-between gap-2">
        <div>
          <Link href={`/vendor/orders/${order.id}`} className="font-mono text-sm font-semibold hover:underline">
            {order.orderNumber}
          </Link>
          <p className="text-xs text-muted-foreground">
            {order.customerName.split(" ")[0]} · placed {timeFormat.format(new Date(order.createdAt))}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </header>
      <ul className="mt-3 space-y-1 text-sm">
        {order.items.map((i, idx) => (
          <li key={idx}>
            <span className="font-medium">{i.quantity} ×</span> {i.name}
            {i.options.length > 0 && (
              <span className="text-muted-foreground"> · {i.options.map((o) => o.name).join(", ")}</span>
            )}
            {i.note && <span className="block text-xs text-pepper-strong">Note: {i.note}</span>}
          </li>
        ))}
      </ul>
      {order.notes && <p className="mt-2 rounded-md bg-muted px-2 py-1 text-xs">Order note: {order.notes}</p>}
      <div className="mt-3 flex items-center justify-between border-t pt-3 text-sm">
        <span className="text-muted-foreground">
          {order.paymentMethod === "cash_on_delivery" ? "Cash on delivery" : "Paid online"}
        </span>
        <span className="font-semibold tabular-nums">{formatNaira(order.subtotalKobo)}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {next && (
          <Button className="flex-1" onClick={advance} disabled={pending}>
            {pending && <Spinner />}
            {next.label}
          </Button>
        )}
        {(order.status === "placed" || order.status === "confirmed") && (
          <ConfirmAction
            action={rejectOrder}
            fields={{ id: order.id }}
            label="Reject"
            size="default"
            title={`Reject order ${order.orderNumber}?`}
            description="The customer is told the reason. If they paid online, they're refunded."
            reason={{ label: "Reason (shown to the customer)", required: true }}
            confirmLabel="Reject order"
            destructive
          />
        )}
        {(order.status === "ready_for_pickup" || order.status === "rider_assigned") && (
          <p className="text-sm text-muted-foreground">
            {order.status === "ready_for_pickup"
              ? "Waiting for a rider to be assigned."
              : "A rider is on the way to collect it."}
          </p>
        )}
      </div>
    </article>
  );
}
