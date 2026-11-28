import { notFound } from "next/navigation";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { createFoodItem } from "@/app/admin/menu/actions";
import { FoodItemForm } from "@/features/admin/components/food-item-form";
import { getCategoryOptions, getSectionOptions } from "@/features/admin/server/menu";
import { getRestaurant } from "@/features/admin/server/restaurants";
import { requireAdmin } from "@/lib/dal";

export const metadata = { title: "Add menu item" };

export default async function NewFoodItemPage({ params }: PageProps<"/admin/restaurants/[id]/menu/new">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [restaurant, sections, categories] = await Promise.all([
    getRestaurant(id),
    getSectionOptions(id),
    getCategoryOptions(),
  ]);
  if (!restaurant) notFound();
  return (
    <div className="max-w-2xl">
      <DashboardPageHeader
        title="Add menu item"
        description={`For ${restaurant.name}. You can add options (protein, extras) after saving.`}
      />
      <FoodItemForm
        action={createFoodItem}
        restaurantId={id}
        sections={sections}
        categories={categories}
        submitLabel="Add item"
      />
    </div>
  );
}
