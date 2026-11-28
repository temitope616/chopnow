import { and, desc, eq, type SQL } from "drizzle-orm";
import { LifeBuoy } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusPill } from "@/components/shared/status-badge";
import { db, schema } from "@/db";
import {
  ListFilters,
  PAGE_SIZE,
  Pagination,
  formatDate,
  pageFromParams,
  str,
} from "@/features/admin/components/list-tools";
import { requireAdmin } from "@/lib/dal";
import { TicketReplyForm } from "./ticket-reply-form";

export const metadata = { title: "Support" };

const { supportTickets, user, orders } = schema;
type TicketStatus = (typeof supportTickets.status.enumValues)[number];

export default async function SupportPage({ searchParams }: PageProps<"/admin/support">) {
  await requireAdmin();
  const sp = await searchParams;
  const status = str(sp.status) ?? "open";
  const page = pageFromParams(sp.page);
  const where: SQL[] = [];
  if (status !== "all" && supportTickets.status.enumValues.includes(status as TicketStatus)) {
    where.push(eq(supportTickets.status, status as TicketStatus));
  }

  const rows = await db
    .select({ ticket: supportTickets, customer: user.name, email: user.email, orderNumber: orders.orderNumber })
    .from(supportTickets)
    .innerJoin(user, eq(user.id, supportTickets.userId))
    .leftJoin(orders, eq(orders.id, supportTickets.orderId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(supportTickets.createdAt))
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);

  return (
    <div className="max-w-4xl">
      <DashboardPageHeader
        title="Support and complaints"
        description="Messages from customers. Replies are sent to the customer's notifications."
      />
      <ListFilters
        filters={[
          {
            name: "status",
            value: status,
            allLabel: "Open",
            options: [
              { value: "in_progress", label: "In progress" },
              { value: "resolved", label: "Resolved" },
              { value: "closed", label: "Closed" },
              { value: "all", label: "All tickets" },
            ],
          },
        ]}
        searchable={false}
      />
      {rows.length === 0 ? (
        <EmptyState icon={LifeBuoy} title="No tickets here" description="Customer support requests appear here." />
      ) : (
        <ul className="space-y-4">
          {rows.slice(0, PAGE_SIZE).map(({ ticket: t, customer, email, orderNumber }) => (
            <li key={t.id} className="rounded-xl border bg-card p-5">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="font-sans text-base font-semibold tracking-normal">{t.subject}</h2>
                  <p className="text-xs text-muted-foreground">
                    {customer} · {email}
                    {orderNumber && ` · Order ${orderNumber}`} · {formatDate(t.createdAt, true)}
                  </p>
                </div>
                <StatusPill tone={t.status === "open" ? "warning" : t.status === "in_progress" ? "info" : "neutral"}>
                  {t.status.replace("_", " ")}
                </StatusPill>
              </div>
              <p className="mt-3 text-sm whitespace-pre-line">{t.message}</p>
              <TicketReplyForm id={t.id} status={t.status} reply={t.adminReply} />
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} hasNext={rows.length > PAGE_SIZE} params={{ status }} basePath="/admin/support" />
    </div>
  );
}
