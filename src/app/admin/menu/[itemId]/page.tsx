import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { FoodItemForm } from "@/features/admin/components/food-item-form";
import { AddOptionForm } from "@/features/admin/components/inline-forms";
import { getCategoryOptions, getFoodItemWithOptions, getSectionOptions } from "@/features/admin/server/menu";
import { requireAdmin } from "@/lib/dal";
import { formatNaira } from "@/lib/money";
import { addFoodOption, deleteFoodItem, deleteFoodOption, setFoodRemoved, updateFoodItem } from "../actions";

export const metadata = { title: "Edit menu item" };

export default async function EditFoodItemPage({ params }: PageProps<"/admin/menu/[itemId]">) {
  await requireAdmin();
  const { itemId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(itemId)) notFound();
  const data = await getFoodItemWithOptions(itemId);
  if (!data) notFound();
  const { item, options } = data;
  const [sections, categories] = await Promise.all([getSectionOptions(item.restaurantId), getCategoryOptions()]);

  return (
    <div className="max-w-2xl">
      <DashboardPageHeader
        title={item.name}
        description={item.restaurant.name}
        actions={
          <Button variant="outline" asChild>
            <Link href={`/admin/restaurants/${item.restaurantId}/menu`}>Back to menu</Link>
          </Button>
        }
      />

      {item.isRemoved && (
        <div role="status" className="mb-4 rounded-xl border border-destructive/30 bg-danger-soft p-4 text-sm">
          <strong>Removed from the site.</strong> {item.removedReason}
        </div>
      )}

      {item.imageUrl && (
        <div className="relative mb-4 aspect-[16/9] overflow-hidden rounded-xl border bg-muted">
          <Image
            src={item.imageUrl}
            alt={item.name}
            fill
            sizes="(max-width: 768px) 100vw, 672px"
            className="object-cover"
          />
        </div>
      )}

      <FoodItemForm
        action={updateFoodItem}
        restaurantId={item.restaurantId}
        sections={sections}
        categories={categories}
        values={item}
        submitLabel="Save changes"
      />

      <section className="mt-8 rounded-xl border bg-card p-5">
        <h2 className="font-sans text-base font-semibold tracking-normal">Options</h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          Choices the customer makes, like protein or extras. Prices are added to the meal price.
        </p>
        {options.length > 0 && (
          <ul className="mb-4 divide-y rounded-lg border">
            {options.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span>
                  <span className="text-muted-foreground">{o.groupName}:</span> {o.name}{" "}
                  <span className="text-muted-foreground">
                    {o.priceKobo ? `+${formatNaira(o.priceKobo)}` : "included"}
                    {o.isRequiredGroup ? " · required" : ""}
                    {o.maxSelect > 1 ? ` · up to ${o.maxSelect}` : ""}
                  </span>
                </span>
                <ConfirmAction
                  action={deleteFoodOption}
                  fields={{ id: o.id, foodItemId: item.id }}
                  label="Remove"
                  variant="ghost"
                  title={`Remove "${o.name}"?`}
                  description="Customers will no longer be able to pick this option."
                  confirmLabel="Remove"
                  destructive
                />
              </li>
            ))}
          </ul>
        )}
        <AddOptionForm action={addFoodOption} foodItemId={item.id} />
      </section>

      <section className="mt-8 flex flex-wrap gap-2 rounded-xl border border-destructive/30 bg-card p-5">
        <div className="w-full">
          <h2 className="font-sans text-base font-semibold tracking-normal">Moderation</h2>
          <p className="mt-1 mb-2 text-sm text-muted-foreground">
            Remove hides an inappropriate listing but keeps it for records. Delete removes it permanently.
          </p>
        </div>
        {item.isRemoved ? (
          <ConfirmAction
            action={setFoodRemoved}
            fields={{ id: item.id, removed: "false" }}
            label="Restore listing"
            title="Restore this listing?"
            description="It becomes visible to customers again."
            confirmLabel="Restore"
          />
        ) : (
          <ConfirmAction
            action={setFoodRemoved}
            fields={{ id: item.id, removed: "true" }}
            label="Remove listing"
            title="Remove this listing?"
            description="It's hidden from customers. The restaurant can see the reason."
            reason={{ label: "Reason", required: true }}
            confirmLabel="Remove"
            destructive
          />
        )}
        <ConfirmAction
          action={deleteFoodItem}
          fields={{ id: item.id }}
          label="Delete permanently"
          variant="destructive"
          title={`Delete ${item.name}?`}
          description="This can't be undone. Past orders keep their own record of the item."
          confirmLabel="Delete"
          destructive
        />
      </section>
    </div>
  );
}
