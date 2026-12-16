import { and, count, desc, eq, gte, ne, sql, sum } from "drizzle-orm";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db, schema } from "@/db";
import { TableCard } from "@/features/admin/components/list-tools";
import { StatCard } from "@/features/admin/components/stat-card";
import { requireAdmin } from "@/lib/dal";
import { formatNaira } from "@/lib/money";

export const metadata = { title: "Reports" };

const { orders, orderItems, foodItems, foodCategories, restaurants, user } = schema;
const TZ = sql.raw("'Africa/Lagos'"); // a literal (not a bind param) so GROUP BY matches the SELECT

/** A simple horizontal bar list: honest numbers, no chart library needed. */
function Bars({
  rows,
  format = (n: number) => String(n),
}: {
  rows: { label: string; value: number }[];
  format?: (n: number) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0) return <p className="p-5 text-sm text-muted-foreground">No data yet.</p>;
  return (
    <ul className="space-y-2 p-5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate text-muted-foreground">{r.label}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full bg-primary" style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <span className="tabular-nums">{format(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card">
      <h2 className="border-b px-5 py-3 font-sans text-sm font-semibold tracking-normal">{title}</h2>
      {children}
    </section>
  );
}

export default async function ReportsPage() {
  await requireAdmin();
  const day = sql<string>`to_char(date_trunc('day', ${orders.createdAt} at time zone ${TZ}), 'Dy DD Mon')`;
  const month = sql<string>`to_char(date_trunc('month', ${orders.deliveredAt} at time zone ${TZ}), 'Mon YYYY')`;
  const week = sql<string>`to_char(date_trunc('week', ${user.createdAt} at time zone ${TZ}), 'DD Mon')`;
  const notCancelled = and(ne(orders.status, "cancelled"), ne(orders.status, "pending_payment"));

  const [daily, monthly, topRestaurants, topCategories, signups, totals] = await Promise.all([
    db
      .select({ label: day, value: count() })
      .from(orders)
      .where(and(notCancelled, gte(orders.createdAt, sql`now() - interval '14 days'`)))
      .groupBy(day, sql`date_trunc('day', ${orders.createdAt} at time zone ${TZ})`)
      .orderBy(sql`date_trunc('day', ${orders.createdAt} at time zone ${TZ})`),
    db
      .select({
        label: month,
        gmv: sum(orders.totalKobo).mapWith(Number),
        commission: sum(orders.commissionKobo).mapWith(Number),
        n: count(),
      })
      .from(orders)
      .where(and(eq(orders.status, "delivered"), gte(orders.deliveredAt, sql`now() - interval '6 months'`)))
      .groupBy(month, sql`date_trunc('month', ${orders.deliveredAt} at time zone ${TZ})`)
      .orderBy(sql`date_trunc('month', ${orders.deliveredAt} at time zone ${TZ})`),
    db
      .select({ label: restaurants.name, value: sum(orders.subtotalKobo).mapWith(Number), n: count() })
      .from(orders)
      .innerJoin(restaurants, eq(restaurants.id, orders.restaurantId))
      .where(and(eq(orders.status, "delivered"), gte(orders.deliveredAt, sql`now() - interval '30 days'`)))
      .groupBy(restaurants.name)
      .orderBy(desc(sum(orders.subtotalKobo)))
      .limit(8),
    db
      .select({ label: foodCategories.name, value: sum(orderItems.quantity).mapWith(Number) })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .innerJoin(foodItems, eq(foodItems.id, orderItems.foodItemId))
      .innerJoin(foodCategories, eq(foodCategories.id, foodItems.foodCategoryId))
      .where(and(notCancelled, gte(orders.createdAt, sql`now() - interval '30 days'`)))
      .groupBy(foodCategories.name)
      .orderBy(desc(sum(orderItems.quantity)))
      .limit(8),
    db
      .select({ label: week, value: count() })
      .from(user)
      .where(and(eq(user.role, "customer"), gte(user.createdAt, sql`now() - interval '8 weeks'`)))
      .groupBy(week, sql`date_trunc('week', ${user.createdAt} at time zone ${TZ})`)
      .orderBy(sql`date_trunc('week', ${user.createdAt} at time zone ${TZ})`),
    db
      .select({
        delivered: count(),
        gmv: sum(orders.totalKobo).mapWith(Number),
        commission: sum(orders.commissionKobo).mapWith(Number),
      })
      .from(orders)
      .where(and(eq(orders.status, "delivered"), gte(orders.deliveredAt, sql`now() - interval '30 days'`))),
  ]);
  const t = totals[0];
  const avg = t.delivered ? Math.round((t.gmv ?? 0) / t.delivered) : 0;

  return (
    <>
      <DashboardPageHeader
        title="Reports"
        description="Real numbers from real orders. Cancelled and unpaid orders are left out. Times are Lagos time."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Delivered (30 days)" value={t.delivered} />
        <StatCard label="Order value (30 days)" value={formatNaira(t.gmv ?? 0)} />
        <StatCard label="Commission (30 days)" value={formatNaira(t.commission ?? 0)} />
        <StatCard label="Average order" value={formatNaira(avg)} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Orders per day (last 14 days)">
          <Bars rows={daily} />
        </Panel>
        <Panel title="New customers per week (last 8 weeks)">
          <Bars rows={signups} />
        </Panel>
        <Panel title="Top restaurants by food sales (30 days)">
          <Bars rows={topRestaurants} format={formatNaira} />
        </Panel>
        <Panel title="Top categories by items sold (30 days)">
          <Bars rows={topCategories} />
        </Panel>
      </div>
      <h2 className="mt-8 mb-3 font-sans text-base font-semibold tracking-normal">
        Monthly revenue (delivered orders)
      </h2>
      <TableCard>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Month</TableHead>
              <TableHead className="text-right">Orders</TableHead>
              <TableHead className="text-right">Order value</TableHead>
              <TableHead className="text-right">Commission</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {monthly.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground">
                  No delivered orders yet.
                </TableCell>
              </TableRow>
            ) : (
              monthly.map((m) => (
                <TableRow key={m.label}>
                  <TableCell>{m.label}</TableCell>
                  <TableCell className="text-right tabular-nums">{m.n}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNaira(m.gmv ?? 0)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNaira(m.commission ?? 0)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableCard>
    </>
  );
}
