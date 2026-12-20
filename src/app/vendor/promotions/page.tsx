import { desc, eq, sql } from "drizzle-orm";
import { BadgePercent } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusPill } from "@/components/shared/status-badge";
import { db, schema } from "@/db";
import { PromoForm } from "@/app/admin/promotions/promo-form";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { formatDate } from "@/features/admin/components/list-tools";
import { vendorPage } from "@/features/vendor/server/page";
import { canPostFood } from "@/features/vendor/server/kyc";
import { formatNaira } from "@/lib/money";
import { createVendorPromo, setVendorPromoActive } from "./actions";

export const metadata = { title: "Promotions" };

export default async function VendorPromotionsPage() {
  const ctx = await vendorPage();
  const promos = await db
    .select({
      p: schema.promoCodes,
      expired: sql<boolean>`coalesce(${schema.promoCodes.expiresAt} < now(), false)`,
    })
    .from(schema.promoCodes)
    .where(eq(schema.promoCodes.restaurantId, ctx.restaurant.id))
    .orderBy(desc(schema.promoCodes.createdAt));
  const allowed = canPostFood(ctx.restaurant);

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        title="Promotions"
        description="Two ways to bring customers in: promo codes for your restaurant, and deals on single meals (set an old price on a meal in Menu)."
      />
      {allowed ? (
        <section className="rounded-xl border bg-card p-5">
          <h2 className="mb-4 font-sans text-base font-semibold tracking-normal">New promo code</h2>
          <PromoForm action={createVendorPromo} />
          <p className="mt-3 text-xs text-muted-foreground">
            Your restaurant pays for these discounts: ChopNow&apos;s commission is worked out on the discounted food
            price.
          </p>
        </section>
      ) : (
        <p className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
          Promotions open up once your verification is approved.
        </p>
      )}

      {promos.length === 0 ? (
        <EmptyState icon={BadgePercent} title="No promo codes yet" description="Codes you create appear here." />
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {promos.map(({ p, expired }) => {
            return (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                <div>
                  <p className="font-mono font-semibold">{p.code}</p>
                  <p className="text-muted-foreground">
                    {p.discountType === "percentage" ? `${p.value / 100}% off` : `${formatNaira(p.value)} off`}
                    {p.minOrderKobo ? ` · min order ${formatNaira(p.minOrderKobo)}` : ""}
                    {p.expiresAt ? ` · ends ${formatDate(p.expiresAt)}` : ""} · used {p.usedCount}
                    {p.usageLimit ? ` / ${p.usageLimit}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {expired ? (
                    <StatusPill>Expired</StatusPill>
                  ) : p.isActive ? (
                    <StatusPill tone="success">Active</StatusPill>
                  ) : (
                    <StatusPill tone="warning">Paused</StatusPill>
                  )}
                  <ConfirmAction
                    action={setVendorPromoActive}
                    fields={{ id: p.id, active: String(!p.isActive) }}
                    label={p.isActive ? "Pause" : "Activate"}
                    title={p.isActive ? `Pause ${p.code}?` : `Activate ${p.code}?`}
                    description={
                      p.isActive ? "Customers can't use it until you activate it again." : "Customers can use it again."
                    }
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
