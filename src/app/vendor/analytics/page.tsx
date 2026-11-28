import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { StatCard } from "@/features/admin/components/stat-card";
import { DailyBarChart } from "@/features/vendor/components/daily-bar-chart";
import { vendorPage } from "@/features/vendor/server/page";
import { getVendorAnalytics } from "@/features/vendor/server/queries";
import { formatNaira } from "@/lib/money";

export const metadata = { title: "Analytics" };

const monthLabel = (ym: string) =>
  new Intl.DateTimeFormat("en-NG", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${ym}-01T00:00:00Z`),
  );

export default async function VendorAnalyticsPage() {
  const ctx = await vendorPage();
  const a = await getVendorAnalytics(ctx.restaurant.id, 14);
  const avg = a.totals.orders ? Math.round(a.totals.sales / a.totals.orders) : 0;

  return (
    <>
      <DashboardPageHeader
        title="Analytics"
        description="Based on your orders (cancelled and unpaid orders aren't counted)."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total orders" value={a.totals.orders} />
        <StatCard label="Food sales" value={formatNaira(a.totals.sales)} />
        <StatCard label="Your earnings" value={formatNaira(a.totals.earnings)} hint="After commission" />
        <StatCard label="Average order" value={formatNaira(avg)} />
      </section>

      <div className="mt-6">
        <DailyBarChart data={a.daily} title="Your earnings, last 14 days" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-3 font-sans text-base font-semibold tracking-normal">Most popular meals</h2>
          {a.popular.length === 0 ? (
            <p className="text-sm text-muted-foreground">Your best sellers will appear here after your first orders.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="py-1 font-medium">Meal</th>
                  <th className="py-1 text-right font-medium">Sold</th>
                  <th className="py-1 text-right font-medium">Sales</th>
                </tr>
              </thead>
              <tbody>
                {a.popular.map((p) => (
                  <tr key={p.name} className="border-t">
                    <td className="py-1.5">{p.name}</td>
                    <td className="py-1.5 text-right tabular-nums">{p.quantity}</td>
                    <td className="py-1.5 text-right tabular-nums">{formatNaira(p.sales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-3 font-sans text-base font-semibold tracking-normal">Monthly revenue</h2>
          {a.monthly.length === 0 ? (
            <p className="text-sm text-muted-foreground">Monthly totals will appear here after your first orders.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="py-1 font-medium">Month</th>
                  <th className="py-1 text-right font-medium">Orders</th>
                  <th className="py-1 text-right font-medium">Sales</th>
                  <th className="py-1 text-right font-medium">You earned</th>
                </tr>
              </thead>
              <tbody>
                {a.monthly.map((m) => (
                  <tr key={m.month} className="border-t">
                    <td className="py-1.5">{monthLabel(m.month)}</td>
                    <td className="py-1.5 text-right tabular-nums">{m.orders}</td>
                    <td className="py-1.5 text-right tabular-nums">{formatNaira(m.sales ?? 0)}</td>
                    <td className="py-1.5 text-right tabular-nums">{formatNaira(m.earnings ?? 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </>
  );
}
