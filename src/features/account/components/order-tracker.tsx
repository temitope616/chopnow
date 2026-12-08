import { Check, ChefHat, ClipboardCheck, PackageCheck, ShoppingBag, Bike } from "lucide-react";
import type { OrderStatusValue } from "@/db/schema";
import { cn } from "@/lib/utils";

const STEPS: { key: OrderStatusValue[]; label: string; icon: typeof Check }[] = [
  { key: ["placed"], label: "Order placed", icon: ShoppingBag },
  { key: ["confirmed"], label: "Restaurant confirmed", icon: ClipboardCheck },
  { key: ["preparing"], label: "Preparing your food", icon: ChefHat },
  { key: ["ready_for_pickup", "rider_assigned"], label: "Ready for pickup", icon: PackageCheck },
  { key: ["out_for_delivery"], label: "On the way", icon: Bike },
  { key: ["delivered"], label: "Delivered", icon: Check },
];

const timeFormat = new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

/** Status-based tracking (no fake GPS): each step lights up as the order moves along. */
export function OrderTracker({
  status,
  history,
}: {
  status: OrderStatusValue;
  history: { toStatus: OrderStatusValue; createdAt: Date }[];
}) {
  const current = STEPS.findIndex((s) => s.key.includes(status));
  return (
    <ol className="relative space-y-0" aria-label="Order progress">
      {STEPS.map((step, i) => {
        const done = current >= i;
        const active = current === i && status !== "delivered";
        const at = history.find((h) => step.key.includes(h.toStatus))?.createdAt;
        return (
          <li key={step.label} className="relative flex gap-4 pb-6 last:pb-0">
            {i < STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-9 left-[17px] h-[calc(100%-2.25rem)] w-0.5",
                  current > i ? "bg-primary" : "bg-border",
                )}
              />
            )}
            <span
              className={cn(
                "relative flex size-9 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                done
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground",
              )}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 animate-ping rounded-full bg-primary/40 motion-reduce:hidden"
                />
              )}
              <step.icon className="relative size-4" aria-hidden="true" />
            </span>
            <div className="pt-1.5">
              <p className={cn("text-sm font-medium", !done && "text-muted-foreground")}>
                {step.label}
                {active && <span className="sr-only"> (current step)</span>}
              </p>
              {at && <p className="text-xs text-muted-foreground">{timeFormat.format(new Date(at))}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
