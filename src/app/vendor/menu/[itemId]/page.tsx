import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { FoodItemForm } from "@/features/admin/components/food-item-form";
import { AddOptionForm } from "@/features/admin/components/inline-forms";
import { getCategoryOptions, getFoodItemWithOptions, getSectionOptions } from "@/features/admin/server/menu";
import { vendorPage } from "@/features/vendor/server/page";
import { formatNaira } from "@/lib/money";
import { addVendorOption, deleteVendorItem, deleteVendorOption, updateVendorItem } from "../actions";

export const metadata = { title: "Edit meal" };

export default async function VendorEditItemPage({ params }: PageProps<"/vendor/menu/[itemId]">) {
  const ctx = await vendorPage();
  const { itemId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(itemId)) notFound();
  const data = await getFoodItemWithOptions(itemId);
  // Another restaurant's meal looks exactly like a missing one.
  if (!data || data.item.restaurantId !== ctx.restaurant.id) notFound();
  const { item, options } = data;
  const [sections, categories] = await Promise.all([getSectionOptions(ctx.restaurant.id), getCategoryOptions()]);

  return (
    <div className="max-w-2xl">
      <DashboardPageHeader
        title={item.name}
        actions={
          <Button variant="outline" asChild>
            <Link href="/vendor/menu">Back to menu</Link>
          </Button>
        }
      />

      {item.isRemoved && (
        <div role="status" className="mb-4 rounded-xl border border-destructive/30 bg-danger-soft p-4 text-sm">
          <strong>ChopNow has hidden this meal from customers.</strong> {item.removedReason} Contact support if you
          think this is a mistake.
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
        showDeal
        action={updateVendorItem}
        restaurantId={ctx.restaurant.id}
        sections={sections}
        categories={categories}
        values={item}
        submitLabel="Save changes"
        showFeatured={false}
      />

      <section className="mt-8 rounded-xl border bg-card p-5">
        <h2 className="font-sans text-base font-semibold tracking-normal">Choices</h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          Things the customer picks, like protein or extras. Extra costs are added to the meal price.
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
                  action={deleteVendorOption}
                  fields={{ id: o.id, foodItemId: item.id }}
                  label="Remove"
                  variant="ghost"
                  title={`Remove "${o.name}"?`}
                  description="Customers will no longer be able to pick it."
                  confirmLabel="Remove"
                  destructive
                />
              </li>
            ))}
          </ul>
        )}
        <AddOptionForm action={addVendorOption} foodItemId={item.id} />
      </section>

      <section className="mt-8 rounded-xl border border-destructive/30 bg-card p-5">
        <h2 className="font-sans text-base font-semibold tracking-normal">Delete meal</h2>
        <p className="mt-1 mb-3 text-sm text-muted-foreground">
          To stop selling it for now, mark it sold out instead. Past orders keep their own record.
        </p>
        <ConfirmAction
          action={deleteVendorItem}
          fields={{ id: item.id }}
          label="Delete meal"
          variant="destructive"
          title={`Delete ${item.name}?`}
          description="This removes it from your menu permanently."
          confirmLabel="Delete"
          destructive
        />
      </section>
    </div>
  );
}
