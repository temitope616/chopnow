import { eq } from "drizzle-orm";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { db, schema } from "@/db";
import { vendorPage } from "@/features/vendor/server/page";
import { VendorSettingsForm } from "./settings-form";

export const metadata = { title: "Settings" };

export default async function VendorSettingsPage() {
  const ctx = await vendorPage();
  const r = await db.query.restaurants.findFirst({
    columns: { prepTimeMin: true, minOrderKobo: true, isOpen: true },
    where: eq(schema.restaurants.id, ctx.restaurant.id),
  });
  if (!r) return null;
  return (
    <div className="max-w-2xl">
      <DashboardPageHeader title="Settings" description="How your restaurant takes orders." />
      <VendorSettingsForm {...r} />
      <p className="mt-4 text-sm text-muted-foreground">
        Delivery fees are set by ChopNow based on your area and the customer&apos;s area. Need to change your team or
        delivery zone? Contact ChopNow support.
      </p>
    </div>
  );
}
