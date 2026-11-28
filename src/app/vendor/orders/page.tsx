import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { OrderStatusBadge } from "@/components/shared/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pagination, TableCard, formatDate, pageFromParams } from "@/features/admin/components/list-tools";
import { OrderCard } from "@/features/vendor/components/order-card";
import { AutoRefresh } from "@/features/vendor/components/vendor-controls";
import { vendorPage } from "@/features/vendor/server/page";
import { getOrderBoard, getOrderHistory, type BoardOrder } from "@/features/vendor/server/queries";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata = { title: "Orders" };

const COLUMNS: { key: string; title: string; statuses: BoardOrder["status"][] }[] = [
  { key: "new", title: "New", statuses: ["placed"] },
  { key: "kitchen", title: "In the kitchen", statuses: ["confirmed", "preparing"] },
  { key: "ready", title: "Ready / with rider", statuses: ["ready_for_pickup", "rider_assigned"] },
];

export default async function VendorOrdersPage({ searchParams }: PageProps<"/vendor/orders">) {
  const ctx = await vendorPage();
  const sp = await searchParams;
  const view = sp.view === "history" ? "history" : "live";

  const tabs = (
    <nav aria-label="Order views" className="mb-6 inline-flex rounded-lg border bg-card p-1">
      {(["live", "history"] as const).map((v) => (
        <Link
          key={v}
          href={v === "live" ? "/vendor/orders" : "/vendor/orders?view=history"}
          aria-current={view === v ? "page" : undefined}
          className={cn(
            "rounded-md px-4 py-1.5 text-sm font-medium",
            view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {v === "live" ? "Live orders" : "History"}
        </Link>
      ))}
    </nav>
  );

  if (view === "history") {
    const page = pageFromParams(sp.page);
    const { rows, hasNext } = await getOrderHistory(ctx.restaurant.id, page);
    return (
      <>
        <DashboardPageHeader title="Orders" description="Every order your restaurant has received." />
        {tabs}
        {rows.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No orders yet"
            description="Orders appear here as soon as customers check out."
          />
        ) : (
          <TableCard>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Placed</TableHead>
                  <TableHead className="text-right">Food total</TableHead>
                  <TableHead className="text-right">You earn</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell>
                      <Link href={`/vendor/orders/${o.id}`} className="font-mono text-sm hover:underline">
                        {o.orderNumber}
                      </Link>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatDate(o.createdAt, true)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNaira(o.subtotalKobo)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNaira(o.restaurantEarningKobo)}</TableCell>
                    <TableCell>
                      <OrderStatusBadge status={o.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableCard>
        )}
        <Pagination page={page} hasNext={hasNext} params={{ view: "history" }} basePath="/vendor/orders" />
      </>
    );
  }

  const board = await getOrderBoard(ctx.restaurant.id);
  return (
    <>
      <AutoRefresh />
      <DashboardPageHeader
        title="Orders"
        description="Accept new orders and move them along. This page updates every 15 seconds."
      />
      {tabs}
      <div className="grid gap-6 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const list = board.filter((o) => col.statuses.includes(o.status));
          return (
            <section key={col.key} aria-labelledby={`col-${col.key}`}>
              <h2
                id={`col-${col.key}`}
                className="mb-3 flex items-center gap-2 font-sans text-base font-semibold tracking-normal"
              >
                {col.title}
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{list.length}</span>
              </h2>
              <div className="space-y-4">
                {list.length === 0 ? (
                  <p className="rounded-xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
                    Nothing here
                  </p>
                ) : (
                  list.map((o) => <OrderCard key={o.id} order={o} />)
                )}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
