import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { RestaurantStatusBadge } from "@/features/admin/components/restaurant-status";
import { StatCard } from "@/features/admin/components/stat-card";
import { OrderCard } from "@/features/vendor/components/order-card";
import { AutoRefresh } from "@/features/vendor/components/vendor-controls";
import { vendorPage } from "@/features/vendor/server/page";
import { getOrderBoard, getVendorOverview } from "@/features/vendor/server/queries";
import { formatNaira } from "@/lib/money";

export const metadata = { title: "Overview" };

const STATUS_NOTE: Record<string, string> = {
  pending_review:
    "ChopNow is reviewing your restaurant. You can set up your menu now; customers will see it once you're approved.",
  rejected: "Your application wasn't approved. Contact ChopNow support for details.",
  suspended: "Your restaurant is suspended and hidden from customers. Contact ChopNow support.",
};

export default async function VendorOverviewPage() {
  const ctx = await vendorPage();
  const [stats, board] = await Promise.all([getVendorOverview(ctx.restaurant.id), getOrderBoard(ctx.restaurant.id)]);
  const needsAction = board.filter((o) => o.status === "placed");

  return (
    <>
      <AutoRefresh />
      <DashboardPageHeader
        title={`Hello, ${ctx.user.name.split(" ")[0]}`}
        description="Today at a glance. This page updates by itself."
        actions={
          <Button variant="outline" asChild>
            <Link href={`/restaurants/${ctx.restaurant.slug}`} target="_blank">
              View your page
            </Link>
          </Button>
        }
      />

      {ctx.restaurant.status !== "approved" && (
        <div
          role="status"
          className="mb-6 flex flex-col gap-2 rounded-xl border border-warning/30 bg-warning-soft p-4 sm:flex-row sm:items-center"
        >
          <RestaurantStatusBadge status={ctx.restaurant.status} />
          <p className="text-sm">{STATUS_NOTE[ctx.restaurant.status]}</p>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Orders today" value={stats.todayOrders} />
        <StatCard
          label="Your earnings today"
          value={formatNaira(stats.todayEarnings)}
          hint="After ChopNow commission"
        />
        <StatCard
          label="Active orders"
          value={stats.active}
          hint={needsAction.length ? `${needsAction.length} waiting for you to accept` : "Nothing waiting"}
          tone={needsAction.length ? "attention" : "default"}
          href="/vendor/orders"
        />
        <StatCard
          label="Delivered (all time)"
          value={stats.deliveredOrders}
          hint={formatNaira(stats.deliveredEarnings)}
          href="/vendor/earnings"
        />
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">New orders</h2>
          <Link href="/vendor/orders" className="text-sm text-muted-foreground hover:text-foreground">
            All active orders
          </Link>
        </div>
        {needsAction.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No new orders right now"
            description={
              ctx.restaurant.isOpen
                ? "New orders appear here within seconds. Keep this page open during opening hours."
                : "You're closed. Switch on 'Open' at the top to start taking orders."
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {needsAction.map((o) => (
              <OrderCard key={o.id} order={o} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
