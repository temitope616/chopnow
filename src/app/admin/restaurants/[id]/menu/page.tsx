import Link from "next/link";
import { notFound } from "next/navigation";
import { UtensilsCrossed } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { Price } from "@/components/shared/price";
import { StatusPill } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { deleteSection, createSection, toggleFoodAvailability } from "@/app/admin/menu/actions";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { AddSectionForm } from "@/features/admin/components/inline-forms";
import { getRestaurant, getRestaurantMenu } from "@/features/admin/server/restaurants";
import { requireAdmin } from "@/lib/dal";

export const metadata = { title: "Menu" };

export default async function RestaurantMenuPage({ params }: PageProps<"/admin/restaurants/[id]/menu">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [restaurant, menu] = await Promise.all([getRestaurant(id), getRestaurantMenu(id)]);
  if (!restaurant) notFound();

  const groups = [
    ...menu.sections.map((s) => ({ section: s, items: menu.items.filter((i) => i.menuSectionId === s.id) })),
    { section: null, items: menu.items.filter((i) => !i.menuSectionId) },
  ].filter((g) => g.section || g.items.length);

  return (
    <>
      <DashboardPageHeader
        title={`${restaurant.name}: menu`}
        description={`${menu.items.length} items in ${menu.sections.length} sections`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href={`/admin/restaurants/${id}`}>Restaurant details</Link>
            </Button>
            <Button asChild>
              <Link href={`/admin/restaurants/${id}/menu/new`}>Add menu item</Link>
            </Button>
          </>
        }
      />

      <div className="mb-6 rounded-xl border bg-card p-4">
        <AddSectionForm action={createSection} restaurantId={id} />
      </div>

      {groups.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No menu yet"
          description="Add a section, then add the restaurant's meals."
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
                    action={deleteSection}
                    fields={{ id: section.id, restaurantId: id }}
                    label="Delete section"
                    variant="ghost"
                    title={`Delete "${section.name}"?`}
                    description="The section heading is removed. Its meals stay on the menu under 'Not in a section'."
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
                        <Link href={`/admin/menu/${item.id}`} className="font-medium hover:underline">
                          {item.name}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <Price kobo={item.priceKobo} className="text-sm" />
                          {item.isRemoved ? (
                            <StatusPill tone="danger">Removed by admin</StatusPill>
                          ) : item.isAvailable ? (
                            <StatusPill tone="success">Available</StatusPill>
                          ) : (
                            <StatusPill>Unavailable</StatusPill>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <ConfirmAction
                          action={toggleFoodAvailability}
                          fields={{ id: item.id, available: String(!item.isAvailable) }}
                          label={item.isAvailable ? "Mark unavailable" : "Mark available"}
                          title={item.isAvailable ? `Mark ${item.name} unavailable?` : `Make ${item.name} available?`}
                          description={
                            item.isAvailable ? "Customers will see it as sold out." : "Customers can order it again."
                          }
                        />
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/admin/menu/${item.id}`}>Edit</Link>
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
