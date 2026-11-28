import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { RestaurantForm } from "@/features/admin/components/restaurant-form";
import { getZoneOptions } from "@/features/admin/server/restaurants";
import { requireAdmin } from "@/lib/dal";
import { createRestaurant } from "../actions";

export const metadata = { title: "Add restaurant" };

export default async function NewRestaurantPage() {
  await requireAdmin();
  const zones = await getZoneOptions();
  return (
    <div className="max-w-3xl">
      <DashboardPageHeader
        title="Add restaurant"
        description="Restaurants you add here are approved straight away. Add the menu on the next screen."
      />
      <RestaurantForm
        action={createRestaurant}
        zones={zones}
        submitLabel="Create restaurant"
        values={{ isDemo: false }}
      />
    </div>
  );
}
