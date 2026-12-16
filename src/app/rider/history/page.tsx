import { History } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { formatDate } from "@/features/admin/components/list-tools";
import { requireRider, riderDeliveries } from "@/features/rider/server";
import { formatNaira } from "@/lib/money";

export const metadata = { title: "History" };

export default async function RiderHistory() {
  const { rider } = await requireRider();
  const done = await riderDeliveries(rider.id, false);
  const earned = done.filter((d) => d.status === "delivered").reduce((s, d) => s + d.riderFeeKobo, 0);
  return (
    <>
      <DashboardPageHeader
        title="Delivery history"
        description={`${done.filter((d) => d.status === "delivered").length} delivered · ${formatNaira(earned)} in delivery fees`}
      />
      {done.length === 0 ? (
        <EmptyState icon={History} title="No deliveries yet" />
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {done.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <span>
                <span className="font-mono font-medium">{d.orderNumber}</span>
                <span className="block text-muted-foreground">
                  {d.restaurantName} → {d.address.area}
                </span>
              </span>
              <span className="text-right">
                <span className="block capitalize">{d.status}</span>
                <span className="text-xs text-muted-foreground">{formatDate(d.deliveredAt ?? d.assignedAt, true)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
