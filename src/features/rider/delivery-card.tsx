"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { MapPin, Phone, Store } from "lucide-react";
import { toast } from "sonner";
import { advanceDelivery, respondToDelivery } from "@/app/rider/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatNaira } from "@/lib/money";
import type { RiderDelivery } from "./server";

const LABEL: Record<string, string> = {
  offered: "New request",
  accepted: "Go to restaurant",
  picked_up: "Delivering",
  delivered: "Delivered",
  declined: "Declined",
  failed: "Failed",
};

export function DeliveryCard({ d }: { d: RiderDelivery }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    start(async () => {
      const res = await fn();
      if (res.ok) toast.success(res.message ?? "Done");
      else toast.error(res.error ?? "Something went wrong");
      router.refresh();
    });
  const fd = (o: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(o)) f.set(k, v);
    return f;
  };
  const a = d.address;
  const cash = d.paymentMethod === "cash_on_delivery" && !d.isPaid;

  return (
    <article className="rounded-2xl border bg-card p-4 shadow-sm">
      <header className="flex items-center justify-between">
        <span className="font-mono text-sm font-semibold">{d.orderNumber}</span>
        <span className="rounded-full bg-pepper-soft px-2.5 py-0.5 text-xs font-semibold text-pepper-strong">
          {LABEL[d.status]}
        </span>
      </header>
      <ol className="mt-4 space-y-3 text-sm">
        <li className="flex gap-3">
          <Store className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            <span className="block font-medium">Pick up: {d.restaurantName}</span>
            <span className="text-muted-foreground">
              {d.restaurantStreet}, {d.restaurantArea}
            </span>
            {d.restaurantPhone && (
              <a href={`tel:${d.restaurantPhone}`} className="ml-2 text-primary underline">
                Call
              </a>
            )}
          </span>
        </li>
        <li className="flex gap-3">
          <MapPin className="mt-0.5 size-4 shrink-0 text-pepper" aria-hidden="true" />
          <span>
            <span className="block font-medium">Deliver to: {a.fullName}</span>
            <span className="text-muted-foreground">
              {a.street}, {a.area}, {a.city}
            </span>
            {a.directions && <span className="block text-muted-foreground">{a.directions}</span>}
          </span>
        </li>
      </ol>
      {cash && (
        <p className="mt-3 rounded-lg bg-warning-soft px-3 py-2 text-sm font-medium text-warning">
          Collect {formatNaira(d.totalKobo)} in cash or transfer
        </p>
      )}
      {d.notes && <p className="mt-2 text-xs text-muted-foreground">Note: {d.notes}</p>}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="outline" asChild>
          <a href={`tel:${a.phone}`}>
            <Phone data-icon="inline-start" /> Call customer
          </a>
        </Button>
        {d.status === "offered" && (
          <>
            <Button
              disabled={pending}
              onClick={() => run(() => respondToDelivery(null, fd({ id: d.id, accept: "true" })))}
            >
              {pending && <Spinner />} Accept
            </Button>
            <Button
              variant="ghost"
              className="col-span-2"
              disabled={pending}
              onClick={() => run(() => respondToDelivery(null, fd({ id: d.id, accept: "false" })))}
            >
              Decline
            </Button>
          </>
        )}
        {d.status === "accepted" && (
          <Button
            variant="pepper"
            disabled={pending}
            onClick={() => run(() => advanceDelivery(null, fd({ id: d.id, step: "picked_up" })))}
          >
            {pending && <Spinner />} Picked up
          </Button>
        )}
        {d.status === "picked_up" && (
          <Button
            variant="pepper"
            disabled={pending}
            onClick={() => run(() => advanceDelivery(null, fd({ id: d.id, step: "delivered" })))}
          >
            {pending && <Spinner />} Delivered
          </Button>
        )}
      </div>
    </article>
  );
}
