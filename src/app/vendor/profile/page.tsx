import { eq } from "drizzle-orm";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { db, schema } from "@/db";
import { vendorPage } from "@/features/vendor/server/page";
import { VendorProfileForm } from "./profile-form";

export const metadata = { title: "Profile" };

export default async function VendorProfilePage() {
  const ctx = await vendorPage();
  const r = await db.query.restaurants.findFirst({ where: eq(schema.restaurants.id, ctx.restaurant.id) });
  if (!r) return null;
  const canEdit = ctx.memberRole === "owner";
  return (
    <div className="max-w-3xl">
      <DashboardPageHeader
        title="Restaurant profile"
        description={
          canEdit ? "What customers see on your restaurant page." : "Only the restaurant owner can change the profile."
        }
      />
      <VendorProfileForm values={r} canEdit={canEdit} />
    </div>
  );
}
