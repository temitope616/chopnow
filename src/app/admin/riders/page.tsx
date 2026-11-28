import { and, count, desc, eq, inArray } from "drizzle-orm";
import { Bike } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusPill } from "@/components/shared/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db, schema } from "@/db";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { TableCard } from "@/features/admin/components/list-tools";
import { requireAdmin } from "@/lib/dal";
import { setRiderStatus } from "./actions";
import { RegisterRiderForm } from "./register-rider-form";

export const metadata = { title: "Riders" };

const { deliveryRiders, user, deliveries } = schema;

export default async function RidersPage() {
  await requireAdmin();
  const riders = await db
    .select({
      id: deliveryRiders.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      vehicleType: deliveryRiders.vehicleType,
      plateNumber: deliveryRiders.plateNumber,
      status: deliveryRiders.status,
      isAvailable: deliveryRiders.isAvailable,
      active: count(deliveries.id),
    })
    .from(deliveryRiders)
    .innerJoin(user, eq(user.id, deliveryRiders.userId))
    .leftJoin(
      deliveries,
      and(eq(deliveries.riderId, deliveryRiders.id), inArray(deliveries.status, ["offered", "accepted", "picked_up"])),
    )
    .groupBy(deliveryRiders.id, user.id)
    .orderBy(desc(deliveryRiders.createdAt));

  return (
    <>
      <DashboardPageHeader
        title="Riders"
        description="Register and approve riders, and see who has active deliveries. Assign riders from an order's page."
      />
      <section className="mb-6 rounded-xl border bg-card p-4">
        <h2 className="mb-1 font-sans text-sm font-semibold tracking-normal">Register a rider</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          The rider signs up for a normal account first. Registering approves them straight away.
        </p>
        <RegisterRiderForm />
      </section>
      {riders.length === 0 ? (
        <EmptyState icon={Bike} title="No riders yet" description="Registered riders appear here." />
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rider</TableHead>
                <TableHead>Vehicle</TableHead>
                <TableHead className="text-right">Active deliveries</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="sr-only">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {riders.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <span className="font-medium">{r.name}</span>
                    <span className="block text-xs text-muted-foreground">{r.phone ?? r.email}</span>
                  </TableCell>
                  <TableCell className="capitalize">
                    {r.vehicleType}
                    {r.plateNumber && (
                      <span className="block text-xs text-muted-foreground normal-case">{r.plateNumber}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{r.active}</TableCell>
                  <TableCell className="space-x-1 whitespace-nowrap">
                    <StatusPill
                      tone={r.status === "approved" ? "success" : r.status === "suspended" ? "danger" : "warning"}
                    >
                      {r.status === "pending_review" ? "Pending" : r.status === "approved" ? "Approved" : "Suspended"}
                    </StatusPill>
                    {r.status === "approved" && (
                      <StatusPill tone={r.isAvailable ? "info" : "neutral"}>
                        {r.isAvailable ? "Online" : "Offline"}
                      </StatusPill>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {r.status === "approved" ? (
                      <ConfirmAction
                        action={setRiderStatus}
                        fields={{ id: r.id, status: "suspended" }}
                        label="Suspend"
                        title={`Suspend ${r.name}?`}
                        description="They go offline and can't receive new deliveries."
                        confirmLabel="Suspend"
                        destructive
                      />
                    ) : (
                      <ConfirmAction
                        action={setRiderStatus}
                        fields={{ id: r.id, status: "approved" }}
                        label="Approve"
                        variant="default"
                        title={`Approve ${r.name}?`}
                        description="They can go online and receive deliveries."
                        confirmLabel="Approve"
                      />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}
    </>
  );
}
