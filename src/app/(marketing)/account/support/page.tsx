import { Suspense } from "react";
import { desc, eq } from "drizzle-orm";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/shared/status-badge";
import { db, schema } from "@/db";
import { SupportTicketForm } from "@/features/account/components/apply-forms";
import { listCustomerOrders } from "@/features/account/server/orders";
import { requireUser } from "@/lib/dal";

export const metadata = { title: "Support" };
const dateFormat = new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Lagos",
});

export default function SupportPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
      <Support />
    </Suspense>
  );
}

async function Support() {
  const u = await requireUser("/account/support");
  const [tickets, orders] = await Promise.all([
    db
      .select()
      .from(schema.supportTickets)
      .where(eq(schema.supportTickets.userId, u.id))
      .orderBy(desc(schema.supportTickets.createdAt))
      .limit(30),
    listCustomerOrders(u.id, 20),
  ]);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_24rem] lg:items-start">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Your messages</h2>
        {tickets.length === 0 && (
          <p className="text-muted-foreground">No messages yet. We usually reply within a few hours.</p>
        )}
        {tickets.map((t) => (
          <article key={t.id} className="rounded-2xl border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-sans text-base font-semibold tracking-normal">{t.subject}</h3>
              <StatusPill tone={t.status === "open" ? "warning" : t.status === "in_progress" ? "info" : "success"}>
                {t.status.replace("_", " ")}
              </StatusPill>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{dateFormat.format(t.createdAt)}</p>
            <p className="mt-2 text-sm whitespace-pre-line">{t.message}</p>
            {t.adminReply && (
              <div className="mt-3 rounded-xl bg-forest-soft p-3 text-sm">
                <p className="text-xs font-semibold text-primary">ChopNow support</p>
                <p className="mt-1 whitespace-pre-line">{t.adminReply}</p>
              </div>
            )}
          </article>
        ))}
      </section>
      <section>
        <h2 className="mb-3 text-lg font-semibold">New message</h2>
        <SupportTicketForm orderNumbers={orders.map((o) => o.orderNumber)} />
      </section>
    </div>
  );
}
