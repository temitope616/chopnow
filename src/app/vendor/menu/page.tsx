import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { Price } from "@/components/shared/price";
import { StatusPill } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { AddSectionForm } from "@/features/admin/components/inline-forms";
import { getRestaurantMenu } from "@/features/admin/server/restaurants";
import { vendorPage } from "@/features/vendor/server/page";
import { createVendorSection, deleteVendorSection, toggleVendorAvailability } from "./actions";

export const metadata = { title: "Menu" };

export default async function VendorMenuPage() {
  const ctx = await vendorPage();
  const menu = await getRestaurantMenu(ctx.restaurant.id);
  const groups = [
    ...menu.sections.map((s) => ({ section: s, items: menu.items.filter((i) => i.menuSectionId === s.id) })),
    { section: null, items: menu.items.filter((i) => !i.menuSectionId) },
  ].filter((g) => g.section || g.items.length);

  return (
    <>
      <DashboardPageHeader
        title="Menu"
        description={`${menu.items.length} meals in ${menu.sections.length} sections. Changes show on your page straight away.`}
        actions={
          <Button asChild>
            <Link href="/vendor/menu/new">Add meal</Link>
          </Button>
        }
      />

      <div className="mb-6 rounded-xl border bg-card p-4">
        <AddSectionForm action={createVendorSection} restaurantId={ctx.restaurant.id} />
      </div>

      {groups.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="Your menu is empty"
          description="Add a section such as Rice or Soups, then add your meals."
        />
      ) : (
        <div className="space-y-6">
          {groups.map(({ section, items }) => (
            <section key={section?.id ?? "none"} className="rounded-xl border bg-card">
              <header className="flex items-center justify-between gap-2 border-b px-4 py-3">
                <h2 className="font-sans text-base font-semibold tracking-normal">
                  {section?.name ?? "Not in a section"}
                </h2>
                {section && (
                  <ConfirmAction
                    action={deleteVendorSection}
                    fields={{ id: section.id }}
                    label="Delete section"
                    variant="ghost"
                    title={`Delete "${section.name}"?`}
                    description="The heading is removed. Its meals stay on your menu under 'Not in a section'."
                    confirmLabel="Delete"
                    destructive
                  />
                )}
              </header>
              {items.length === 0 ? (
                <p className="px-4 py-6 text-sm text-muted-foreground">No meals in this section yet.</p>
              ) : (
                <ul className="divide-y">
                  {items.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <Link href={`/vendor/menu/${item.id}`} className="font-medium hover:underline">
                          {item.name}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <Price kobo={item.priceKobo} className="text-sm" />
                          {item.isRemoved ? (
                            <StatusPill tone="danger">Removed by ChopNow</StatusPill>
                          ) : item.isAvailable ? (
                            <StatusPill tone="success">Available</StatusPill>
                          ) : (
                            <StatusPill>Sold out</StatusPill>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <ConfirmAction
                          action={toggleVendorAvailability}
                          fields={{ id: item.id, available: String(!item.isAvailable) }}
                          label={item.isAvailable ? "Mark sold out" : "Back on menu"}
                          title={
                            item.isAvailable ? `Mark ${item.name} sold out?` : `Put ${item.name} back on the menu?`
                          }
                          description={
                            item.isAvailable
                              ? "Customers see it as sold out until you switch it back."
                              : "Customers can order it again."
                          }
                        />
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/vendor/menu/${item.id}`}>Edit</Link>
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
