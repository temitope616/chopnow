import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { FoodItemForm } from "@/features/admin/components/food-item-form";
import { getCategoryOptions, getSectionOptions } from "@/features/admin/server/menu";
import { vendorPage } from "@/features/vendor/server/page";
import { createVendorItem } from "../actions";

export const metadata = { title: "Add meal" };

export default async function VendorNewItemPage() {
  const ctx = await vendorPage();
  const [sections, categories] = await Promise.all([getSectionOptions(ctx.restaurant.id), getCategoryOptions()]);
  return (
    <div className="max-w-2xl">
      <DashboardPageHeader title="Add meal" description="You can add choices like protein or extras after saving." />
      <FoodItemForm
        showDeal
        action={createVendorItem}
        restaurantId={ctx.restaurant.id}
        sections={sections}
        categories={categories}
        submitLabel="Add meal"
        showFeatured={false}
      />
    </div>
  );
}
