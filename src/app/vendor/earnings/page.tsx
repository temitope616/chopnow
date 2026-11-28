import { Wallet } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusPill } from "@/components/shared/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TableCard, formatDate } from "@/features/admin/components/list-tools";
import { StatCard } from "@/features/admin/components/stat-card";
import { vendorPage } from "@/features/vendor/server/page";
import { getVendorEarnings } from "@/features/vendor/server/queries";
import { formatNaira } from "@/lib/money";

export const metadata = { title: "Earnings" };

export default async function VendorEarningsPage() {
  const ctx = await vendorPage();
  const e = await getVendorEarnings(ctx.restaurant.id);

  return (
    <>
      <DashboardPageHeader
        title="Earnings"
        description="From delivered orders. ChopNow pays you weekly by bank transfer."
      />
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Food sales" value={formatNaira(e.gross)} hint={`${e.orders} delivered orders`} />
        <StatCard label="ChopNow commission" value={formatNaira(e.commission)} />
        <StatCard label="Your earnings" value={formatNaira(e.net)} hint="Sales minus commission" />
        <StatCard
          label="Not yet paid out"
          value={formatNaira(e.unpaid)}
          hint={`${formatNaira(e.paidOut)} paid so far`}
          tone={e.unpaid ? "attention" : "default"}
        />
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">Payouts</h2>
        {e.payouts.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No payouts yet"
            description="Weekly payouts appear here once ChopNow sends them, with the bank reference."
          />
        ) : (
          <TableCard>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead className="text-right">Sales</TableHead>
                  <TableHead className="text-right">Commission</TableHead>
                  <TableHead className="text-right">Paid to you</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {e.payouts.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="whitespace-nowrap">
                      {formatDate(p.periodStart)} – {formatDate(p.periodEnd)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatNaira(p.grossKobo)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNaira(p.commissionKobo)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNaira(p.netKobo)}</TableCell>
                    <TableCell>
                      <StatusPill tone={p.status === "paid" ? "success" : p.status === "failed" ? "danger" : "warning"}>
                        {p.status}
                      </StatusPill>
                      {p.bankReference && (
                        <span className="ml-2 font-mono text-xs text-muted-foreground">{p.bankReference}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableCard>
        )}
      </section>
    </>
  );
}
