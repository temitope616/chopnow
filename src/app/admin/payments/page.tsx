import Link from "next/link";
import { and, desc, eq, ilike, sql, sum, type SQL } from "drizzle-orm";
import { CreditCard } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusPill } from "@/components/shared/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db, schema } from "@/db";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import {
  ListFilters,
  PAGE_SIZE,
  Pagination,
  TableCard,
  formatDate,
  pageFromParams,
  str,
} from "@/features/admin/components/list-tools";
import { StatCard } from "@/features/admin/components/stat-card";
import { requireAdmin } from "@/lib/dal";
import { formatNaira } from "@/lib/money";
import { recordRefund } from "./actions";

export const metadata = { title: "Payments" };

const { payments, orders } = schema;
type PaymentStatus = (typeof payments.status.enumValues)[number];

const tone: Record<PaymentStatus, "success" | "danger" | "warning" | "neutral"> = {
  success: "success",
  failed: "danger",
  abandoned: "neutral",
  initialized: "warning",
  refunded: "neutral",
  partially_refunded: "neutral",
};

export default async function PaymentsPage({ searchParams }: PageProps<"/admin/payments">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = str(sp.q);
  const status = str(sp.status);
  const page = pageFromParams(sp.page);

  const where: SQL[] = [];
  if (q) where.push(ilike(payments.reference, `%${q}%`));
  if (status && payments.status.enumValues.includes(status as PaymentStatus))
    where.push(eq(payments.status, status as PaymentStatus));

  const [rows, totals] = await Promise.all([
    db
      .select({
        id: payments.id,
        reference: payments.reference,
        amountKobo: payments.amountKobo,
        status: payments.status,
        channel: payments.channel,
        paidAt: payments.paidAt,
        createdAt: payments.createdAt,
        orderId: orders.id,
        orderNumber: orders.orderNumber,
      })
      .from(payments)
      .innerJoin(orders, eq(orders.id, payments.orderId))
      .where(where.length ? and(...where) : undefined)
      .orderBy(desc(payments.createdAt))
      .limit(PAGE_SIZE + 1)
      .offset((page - 1) * PAGE_SIZE),
    db
      .select({
        received: sum(sql`case when ${payments.status} = 'success' then ${payments.amountKobo} else 0 end`).mapWith(
          Number,
        ),
        refunded: sum(sql`case when ${payments.status} = 'refunded' then ${payments.amountKobo} else 0 end`).mapWith(
          Number,
        ),
        failed: sum(sql`case when ${payments.status} = 'failed' then 1 else 0 end`).mapWith(Number),
      })
      .from(payments),
  ]);
  const t = totals[0];

  return (
    <>
      <DashboardPageHeader
        title="Payments"
        description="Paystack transactions. Payments are only marked successful after server-side verification with Paystack."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Received" value={formatNaira(t.received ?? 0)} />
        <StatCard label="Refunded" value={formatNaira(t.refunded ?? 0)} />
        <StatCard label="Failed attempts" value={t.failed ?? 0} />
      </div>
      <ListFilters
        q={q}
        placeholder="Search Paystack reference"
        filters={[
          {
            name: "status",
            value: status,
            allLabel: "All statuses",
            options: payments.status.enumValues.map((s) => ({ value: s, label: s.replace("_", " ") })),
          },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No payments yet"
          description="Online payments appear here once checkout is live (Phase 7)."
        />
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="sr-only">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.slice(0, PAGE_SIZE).map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono text-xs">{p.reference}</TableCell>
                  <TableCell>
                    <Link href={`/admin/orders/${p.orderId}`} className="font-mono text-xs hover:underline">
                      {p.orderNumber}
                    </Link>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{formatDate(p.paidAt ?? p.createdAt, true)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNaira(p.amountKobo)}</TableCell>
                  <TableCell>
                    <StatusPill tone={tone[p.status]}>{p.status.replace("_", " ")}</StatusPill>
                  </TableCell>
                  <TableCell className="text-right">
                    {p.status === "success" && (
                      <ConfirmAction
                        action={recordRefund}
                        fields={{ id: p.id }}
                        label="Record refund"
                        title="Record a refund?"
                        description="Issue the refund in your Paystack dashboard first, then record it here so the books match."
                        reason={{ label: "Note (e.g. Paystack refund reference)", required: true }}
                        confirmLabel="Record refund"
                      />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}
      <Pagination page={page} hasNext={rows.length > PAGE_SIZE} params={{ q, status }} basePath="/admin/payments" />
    </>
  );
}
