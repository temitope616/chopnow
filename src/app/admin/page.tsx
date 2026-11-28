import Link from "next/link";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/features/admin/components/list-tools";
import { StatCard } from "@/features/admin/components/stat-card";
import { getOverview } from "@/features/admin/server/overview";
import { requireAdmin } from "@/lib/dal";
import { formatNaira } from "@/lib/money";

export const metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  await requireAdmin();
  const o = await getOverview();

  return (
    <>
      <DashboardPageHeader
        title="Overview"
        description="Live figures from the database. Revenue counts delivered orders only."
        actions={
          <Button asChild>
            <Link href="/admin/restaurants/new">Add restaurant</Link>
          </Button>
        }
      />

      <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Gross order value" value={formatNaira(o.money.gross)} hint="Delivered orders" />
        <StatCard
          label="Platform revenue"
          value={formatNaira(o.money.platformRevenue)}
          hint="Commission + service fees"
        />
        <StatCard
          label="Active orders"
          value={o.orders.active}
          hint={o.orders.awaitingPayment ? `${o.orders.awaitingPayment} awaiting payment` : "In progress now"}
          href="/admin/orders"
        />
        <StatCard
          label="Restaurants"
          value={o.restaurants.approved}
          hint={
            o.restaurants.pending ? `${o.restaurants.pending} waiting for approval` : `${o.restaurants.total} total`
          }
          tone={o.restaurants.pending ? "attention" : "default"}
          href="/admin/restaurants?status=pending_review"
        />
        <StatCard label="Customers" value={o.customers} href="/admin/customers" />
        <StatCard
          label="Total orders"
          value={o.orders.total}
          hint={`${o.orders.delivered} delivered · ${o.orders.cancelled} cancelled`}
        />
        <StatCard label="Riders available" value={o.activeRiders} href="/admin/riders" />
        <StatCard
          label="Open support tickets"
          value={o.openTickets}
          tone={o.openTickets ? "attention" : "default"}
          href="/admin/support"
        />
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent admin activity</h2>
          <Link href="/admin/audit-log" className="text-sm text-muted-foreground hover:text-foreground">
            View all
          </Link>
        </div>
        {o.recentActivity.length === 0 ? (
          <p className="rounded-xl border border-dashed bg-card p-6 text-sm text-muted-foreground">
            No admin actions yet. Changes you make appear here.
          </p>
        ) : (
          <ul className="divide-y rounded-xl border bg-card">
            {o.recentActivity.map((a) => (
              <li key={a.id} className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-sm">{a.summary ?? `${a.action} ${a.entityType}`}</span>
                <span className="text-xs text-muted-foreground">
                  {a.actorEmail} · {formatDate(a.createdAt, true)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
