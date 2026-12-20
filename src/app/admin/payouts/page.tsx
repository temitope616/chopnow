import { and, count, desc, eq, gt, sql, sum } from "drizzle-orm";
import { Wallet } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db, schema } from "@/db";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { TableCard, formatDate } from "@/features/admin/components/list-tools";
import { StatCard } from "@/features/admin/components/stat-card";
import { requireAdmin } from "@/lib/dal";
import { formatNaira } from "@/lib/money";
import { recordPayout } from "./actions";

export const metadata = { title: "Payouts" };

const { orders, restaurants, restaurantPayouts } = schema;

export default async function PayoutsPage() {
  await requireAdmin();
  const lastPayout = sql`coalesce((select max(${restaurantPayouts.periodEnd}) from ${restaurantPayouts} where ${restaurantPayouts.restaurantId} = ${restaurants.id}), '-infinity'::timestamptz)`;

  const [owed, history] = await Promise.all([
    db
      .select({
        id: restaurants.id,
        name: restaurants.name,
        orders: count(orders.id),
        net: sum(orders.restaurantEarningKobo).mapWith(Number),
        commission: sum(orders.commissionKobo).mapWith(Number),
      })
      .from(restaurants)
      .innerJoin(
        orders,
        and(
          eq(orders.restaurantId, restaurants.id),
          eq(orders.status, "delivered"),
          eq(orders.settledBySplit, false), // Paystack Split already paid these
          gt(orders.deliveredAt, lastPayout),
        ),
      )
      .groupBy(restaurants.id, restaurants.name)
      .orderBy(desc(sum(orders.restaurantEarningKobo))),
    db
      .select({
        id: restaurantPayouts.id,
        name: restaurants.name,
        netKobo: restaurantPayouts.netKobo,
        commissionKobo: restaurantPayouts.commissionKobo,
        bankReference: restaurantPayouts.bankReference,
        paidAt: restaurantPayouts.paidAt,
        periodStart: restaurantPayouts.periodStart,
        periodEnd: restaurantPayouts.periodEnd,
      })
      .from(restaurantPayouts)
      .innerJoin(restaurants, eq(restaurants.id, restaurantPayouts.restaurantId))
      .orderBy(desc(restaurantPayouts.createdAt))
      .limit(30),
  ]);
  const totalOwed = owed.reduce((a, r) => a + (r.net ?? 0), 0);

  return (
    <>
      <DashboardPageHeader
        title="Payouts"
        description="What each restaurant has earned from delivered orders since its last payout. Send the bank transfer first, then record it here."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <StatCard label="Owed to restaurants" value={formatNaira(totalOwed)} />
        <StatCard label="Restaurants waiting" value={owed.length} />
      </div>

      {owed.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Nothing owed right now"
          description="Earnings appear here once orders are delivered."
        />
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Restaurant</TableHead>
                <TableHead className="text-right">Delivered orders</TableHead>
                <TableHead className="text-right">Commission kept</TableHead>
                <TableHead className="text-right">To pay</TableHead>
                <TableHead className="sr-only">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {owed.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.orders}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNaira(r.commission ?? 0)}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{formatNaira(r.net ?? 0)}</TableCell>
                  <TableCell className="text-right">
                    <ConfirmAction
                      action={recordPayout}
                      fields={{ id: r.id }}
                      label="Record payout"
                      title={`Record payout to ${r.name}?`}
                      description={`Only do this after you've sent ${formatNaira(r.net ?? 0)} by bank transfer. It covers every delivered order up to now.`}
                      reason={{ label: "Bank transfer reference", required: true }}
                      confirmLabel="Record payout"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}

      <h2 className="mt-8 mb-3 font-sans text-base font-semibold tracking-normal">Payout history</h2>
      {history.length === 0 ? (
        <p className="text-sm text-muted-foreground">No payouts recorded yet.</p>
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Restaurant</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>{p.name}</TableCell>
                  <TableCell className="text-xs whitespace-nowrap">
                    {formatDate(p.periodStart)} to {formatDate(p.periodEnd)}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{p.bankReference}</TableCell>
                  <TableCell className="whitespace-nowrap">{p.paidAt ? formatDate(p.paidAt, true) : "-"}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNaira(p.netKobo)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}
    </>
  );
}
