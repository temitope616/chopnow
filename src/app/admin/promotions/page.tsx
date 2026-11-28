import { desc, eq, sql } from "drizzle-orm";
import { BadgePercent } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusPill } from "@/components/shared/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db, schema } from "@/db";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { TableCard, formatDate } from "@/features/admin/components/list-tools";
import { getRestaurantOptions } from "@/features/admin/server/menu";
import { requireAdmin } from "@/lib/dal";
import { formatNaira } from "@/lib/money";
import { deletePromo, setPromoActive } from "./actions";
import { PromoForm } from "./promo-form";

export const metadata = { title: "Promotions" };

const { promoCodes, restaurants } = schema;

export default async function PromotionsPage() {
  await requireAdmin();
  const [promos, restaurantOptions] = await Promise.all([
    db
      .select({
        promo: promoCodes,
        restaurant: restaurants.name,
        expired: sql<boolean>`coalesce(${promoCodes.expiresAt} < now(), false)`,
      })
      .from(promoCodes)
      .leftJoin(restaurants, eq(restaurants.id, promoCodes.restaurantId))
      .orderBy(desc(promoCodes.createdAt)),
    getRestaurantOptions(),
  ]);

  return (
    <>
      <DashboardPageHeader
        title="Promotions"
        description="Discount codes customers enter at checkout. Totals are always recalculated on the server."
      />
      <section className="mb-6 rounded-xl border bg-card p-5">
        <h2 className="mb-4 font-sans text-base font-semibold tracking-normal">New promo code</h2>
        <PromoForm restaurants={restaurantOptions} />
      </section>
      {promos.length === 0 ? (
        <EmptyState icon={BadgePercent} title="No promo codes yet" />
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead>Applies to</TableHead>
                <TableHead>Valid</TableHead>
                <TableHead className="text-right">Used</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="sr-only">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {promos.map(({ promo: p, restaurant, expired }) => {
                const usedUp = p.usageLimit !== null && p.usedCount >= p.usageLimit;
                return (
                  <TableRow key={p.id}>
                    <TableCell>
                      <span className="font-mono font-medium">{p.code}</span>
                      {p.description && <span className="block text-xs text-muted-foreground">{p.description}</span>}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {p.discountType === "percentage" ? `${p.value / 100}%` : formatNaira(p.value)}
                      {p.maxDiscountKobo ? (
                        <span className="block text-xs text-muted-foreground">
                          max {formatNaira(p.maxDiscountKobo)}
                        </span>
                      ) : null}
                      {p.minOrderKobo ? (
                        <span className="block text-xs text-muted-foreground">
                          min order {formatNaira(p.minOrderKobo)}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell>{restaurant ?? "All restaurants"}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap">
                      {p.startsAt ? formatDate(p.startsAt) : "Now"} → {p.expiresAt ? formatDate(p.expiresAt) : "No end"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {p.usedCount}
                      {p.usageLimit ? ` / ${p.usageLimit}` : ""}
                    </TableCell>
                    <TableCell>
                      {expired ? (
                        <StatusPill>Expired</StatusPill>
                      ) : usedUp ? (
                        <StatusPill>Used up</StatusPill>
                      ) : p.isActive ? (
                        <StatusPill tone="success">Active</StatusPill>
                      ) : (
                        <StatusPill tone="warning">Paused</StatusPill>
                      )}
                    </TableCell>
                    <TableCell className="space-x-1 text-right whitespace-nowrap">
                      <ConfirmAction
                        action={setPromoActive}
                        fields={{ id: p.id, active: String(!p.isActive) }}
                        label={p.isActive ? "Pause" : "Activate"}
                        title={p.isActive ? `Pause ${p.code}?` : `Activate ${p.code}?`}
                        description={
                          p.isActive
                            ? "Customers can't use it until you activate it again."
                            : "Customers can use it at checkout."
                        }
                      />
                      <ConfirmAction
                        action={deletePromo}
                        fields={{ id: p.id }}
                        label="Delete"
                        variant="ghost"
                        title={`Delete ${p.code}?`}
                        description="Orders that already used it keep their discount."
                        confirmLabel="Delete"
                        destructive
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableCard>
      )}
    </>
  );
}
