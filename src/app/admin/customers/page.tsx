import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { Users } from "lucide-react";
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
import { requireAdmin } from "@/lib/dal";
import { reactivateUser, setUserRole, suspendUser } from "./actions";

export const metadata = { title: "Customers" };

const { user, orders } = schema;

export default async function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const q = str(sp.q);
  const filter = str(sp.filter);
  const page = pageFromParams(sp.page);

  const where: SQL[] = [];
  if (q) where.push(or(ilike(user.name, `%${q}%`), ilike(user.email, `%${q}%`), ilike(user.phone, `%${q}%`))!);
  if (filter === "suspended") where.push(eq(user.banned, true));
  if (filter === "admins") where.push(eq(user.role, "admin"));
  if (filter === "unverified") where.push(eq(user.emailVerified, false));

  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      banned: user.banned,
      banReason: user.banReason,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      orders: count(orders.id),
    })
    .from(user)
    .leftJoin(orders, eq(orders.customerId, user.id))
    .where(where.length ? and(...where) : undefined)
    .groupBy(user.id)
    .orderBy(desc(user.createdAt))
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);
  const hasNext = rows.length > PAGE_SIZE;

  return (
    <>
      <DashboardPageHeader
        title="Customers and accounts"
        description="Everyone with a ChopNow account. Suspend, reactivate or grant admin access."
      />
      <ListFilters
        q={q}
        placeholder="Search name, email or phone"
        filters={[
          {
            name: "filter",
            value: filter,
            allLabel: "All accounts",
            options: [
              { value: "suspended", label: "Suspended" },
              { value: "admins", label: "Admins" },
              { value: "unverified", label: "Email not verified" },
            ],
          },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState icon={Users} title="No accounts found" />
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="sr-only">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.slice(0, PAGE_SIZE).map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">
                    {u.name}
                    {u.id === admin.id && <span className="ml-1 text-xs text-muted-foreground">(you)</span>}
                  </TableCell>
                  <TableCell>
                    {u.email}
                    {!u.emailVerified && <span className="block text-xs text-warning">Not verified</span>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{formatDate(u.createdAt)}</TableCell>
                  <TableCell className="text-right tabular-nums">{u.orders}</TableCell>
                  <TableCell className="space-x-1 whitespace-nowrap">
                    {u.banned ? (
                      <StatusPill tone="danger">Suspended</StatusPill>
                    ) : (
                      <StatusPill tone="success">Active</StatusPill>
                    )}
                    {u.role === "admin" && <StatusPill tone="info">Admin</StatusPill>}
                  </TableCell>
                  <TableCell className="space-x-1 text-right whitespace-nowrap">
                    {u.id !== admin.id && (
                      <>
                        {u.banned ? (
                          <ConfirmAction
                            action={reactivateUser}
                            fields={{ id: u.id }}
                            label="Reactivate"
                            title={`Reactivate ${u.name}?`}
                            description={`They can log in and order again.${u.banReason ? ` Suspended for: ${u.banReason}` : ""}`}
                            confirmLabel="Reactivate"
                          />
                        ) : (
                          <ConfirmAction
                            action={suspendUser}
                            fields={{ id: u.id }}
                            label="Suspend"
                            title={`Suspend ${u.name}?`}
                            description="They're signed out immediately and can't log in until reactivated."
                            reason={{ label: "Reason (kept in the audit log)", required: true }}
                            confirmLabel="Suspend"
                            destructive
                          />
                        )}
                        <ConfirmAction
                          action={setUserRole}
                          fields={{ id: u.id, role: u.role === "admin" ? "customer" : "admin" }}
                          label={u.role === "admin" ? "Remove admin" : "Make admin"}
                          variant="ghost"
                          title={
                            u.role === "admin" ? `Remove admin access from ${u.name}?` : `Make ${u.name} an admin?`
                          }
                          description={
                            u.role === "admin"
                              ? "They keep their customer account but lose access to this dashboard."
                              : "Admins can see and change everything on ChopNow, including payments and settings."
                          }
                          confirmLabel="Confirm"
                        />
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}
      <Pagination page={page} hasNext={hasNext} params={{ q, filter }} basePath="/admin/customers" />
    </>
  );
}
