import { after } from "next/server";
import { maybeCancelStaleUnpaidOrders } from "@/features/payments/cleanup";
import Link from "next/link";
import { and, desc, eq, ilike, type SQL } from "drizzle-orm";
import { ClipboardList } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { Price } from "@/components/shared/price";
import { OrderStatusBadge } from "@/components/shared/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db, schema } from "@/db";
import type { OrderStatusValue } from "@/db/schema";
import {
  ListFilters,
  PAGE_SIZE,
  Pagination,
  TableCard,
  formatDate,
  pageFromParams,
  str,
} from "@/features/admin/components/list-tools";
import { ORDER_STATUS_LABELS } from "@/features/orders/transitions";
import { requireAdmin } from "@/lib/dal";

export const metadata = { title: "Orders" };

const { orders, restaurants, user } = schema;

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin();
  after(maybeCancelStaleUnpaidOrders);
  const sp = await searchParams;
  const q = str(sp.q);
  const status = str(sp.status);
  const page = pageFromParams(sp.page);

  const where: SQL[] = [];
  if (q) where.push(ilike(orders.orderNumber, `%${q}%`));
  if (status && orders.status.enumValues.includes(status as OrderStatusValue))
    where.push(eq(orders.status, status as OrderStatusValue));

  const rows = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      totalKobo: orders.totalKobo,
      paymentMethod: orders.paymentMethod,
      isPaid: orders.isPaid,
      createdAt: orders.createdAt,
      restaurant: restaurants.name,
      customer: user.name,
    })
    .from(orders)
    .innerJoin(restaurants, eq(restaurants.id, orders.restaurantId))
    .innerJoin(user, eq(user.id, orders.customerId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);

  return (
    <>
      <DashboardPageHeader
        title="Orders"
        description="Every order on ChopNow. Open one to change its status, assign a rider or cancel it."
      />
      <ListFilters
        q={q}
        placeholder="Search order number, e.g. CN-261128"
        filters={[
          {
            name: "status",
            value: status,
            allLabel: "All statuses",
            options: Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => ({ value, label })),
          },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={q || status ? "No orders match" : "No orders yet"}
          description={
            q || status ? "Try a different search or status." : "Orders appear here as soon as customers check out."
          }
        />
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Restaurant</TableHead>
                <TableHead>Placed</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.slice(0, PAGE_SIZE).map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-medium">
                    <Link href={`/admin/orders/${o.id}`} className="font-mono hover:underline">
                      {o.orderNumber}
                    </Link>
                  </TableCell>
                  <TableCell>{o.customer}</TableCell>
                  <TableCell>{o.restaurant}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDate(o.createdAt, true)}</TableCell>
                  <TableCell className="text-right">
                    <Price kobo={o.totalKobo} />
                  </TableCell>
                  <TableCell className="text-xs whitespace-nowrap">
                    {o.paymentMethod === "paystack" ? "Paystack" : "Cash"} · {o.isPaid ? "Paid" : "Unpaid"}
                  </TableCell>
                  <TableCell>
                    <OrderStatusBadge status={o.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}
      <Pagination page={page} hasNext={rows.length > PAGE_SIZE} params={{ q, status }} basePath="/admin/orders" />
    </>
  );
}
