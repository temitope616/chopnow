import Link from "next/link";
import { Suspense } from "react";
import { desc, eq } from "drizzle-orm";
import { Bell } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { db, schema } from "@/db";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { requireUser } from "@/lib/dal";
import { cn } from "@/lib/utils";
import { markNotificationsRead } from "../actions";

export const metadata = { title: "Notifications" };
const dateFormat = new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Lagos",
});

export default function NotificationsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
      <Notifications />
    </Suspense>
  );
}

async function Notifications() {
  const user = await requireUser("/account/notifications");
  const rows = await db
    .select()
    .from(schema.notifications)
    .where(eq(schema.notifications.userId, user.id))
    .orderBy(desc(schema.notifications.createdAt))
    .limit(50);
  if (rows.length === 0)
    return (
      <EmptyState
        icon={Bell}
        title="No notifications yet"
        description="Order updates and replies from support will appear here."
      />
    );
  const unread = rows.filter((r) => !r.readAt).length;
  return (
    <div className="max-w-2xl">
      {unread > 0 && (
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">{unread} unread</p>
          <ConfirmAction
            action={markNotificationsRead}
            fields={{}}
            label="Mark all as read"
            variant="ghost"
            title="Mark all as read?"
            description="They'll stay here, just without the unread dot."
            confirmLabel="Mark as read"
          />
        </div>
      )}
      <ul className="divide-y rounded-xl border bg-card">
        {rows.map((n) => (
          <li key={n.id} className="flex gap-3 p-4">
            <span
              aria-hidden="true"
              className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-pepper")}
            />
            <div className="min-w-0">
              {n.link ? (
                <Link href={n.link} className="font-medium hover:underline">
                  {n.title}
                </Link>
              ) : (
                <p className="font-medium">{n.title}</p>
              )}
              {n.body && <p className="text-sm text-muted-foreground">{n.body}</p>}
              <p className="text-xs text-muted-foreground">{dateFormat.format(n.createdAt)}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
