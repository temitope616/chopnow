import { Bike } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { DeliveryCard } from "@/features/rider/delivery-card";
import { requireRider, riderDeliveries } from "@/features/rider/server";
import { AutoRefresh } from "@/features/vendor/components/vendor-controls";
import { PullToRefresh } from "@/components/fx/pull-to-refresh";
import { setAvailability } from "./actions";

export const metadata = { title: "Deliveries" };

export default async function RiderHome() {
  const { rider } = await requireRider();
  const active = await riderDeliveries(rider.id, true);
  return (
    <>
      <AutoRefresh seconds={20} />
      <PullToRefresh />
      <DashboardPageHeader
        title="Your deliveries"
        description={
          rider.isAvailable
            ? "You're online. New requests appear here."
            : "You're offline. Go online to get delivery requests."
        }
        actions={
          <ConfirmAction
            action={setAvailability}
            fields={{ available: String(!rider.isAvailable) }}
            label={rider.isAvailable ? "Go offline" : "Go online"}
            variant={rider.isAvailable ? "outline" : "default"}
            size="default"
            title={rider.isAvailable ? "Go offline?" : "Go online?"}
            description={
              rider.isAvailable ? "You won't get new delivery requests." : "ChopNow can send you delivery requests."
            }
          />
        }
      />
      {active.length === 0 ? (
        <EmptyState
          icon={Bike}
          title="No deliveries right now"
          description="When ChopNow assigns you an order, it shows up here with pickup and drop-off details."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {active.map((d) => (
            <DeliveryCard key={d.id} d={d} />
          ))}
        </div>
      )}
    </>
  );
}
