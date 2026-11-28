import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { Price } from "@/components/shared/price";
import { StatusPill } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ListFilters, Pagination, TableCard, pageFromParams, str } from "@/features/admin/components/list-tools";
import { getRestaurantOptions, listAllFoodItems } from "@/features/admin/server/menu";
import { requireAdmin } from "@/lib/dal";

export const metadata = { title: "Menu items" };

export default async function AdminMenuItemsPage({ searchParams }: PageProps<"/admin/menu">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = str(sp.q);
  const state = str(sp.state);
  const restaurantId = str(sp.restaurant);
  const page = pageFromParams(sp.page);
  const [{ rows, hasNext }, restaurants] = await Promise.all([
    listAllFoodItems({
      q,
      state,
      restaurantId: restaurantId && /^[0-9a-f-]{36}$/i.test(restaurantId) ? restaurantId : undefined,
      page,
    }),
    getRestaurantOptions(),
  ]);

  return (
    <>
      <DashboardPageHeader
        title="Menu items"
        description="Every meal on ChopNow. Remove inappropriate listings or jump to a restaurant's menu."
      />
      <ListFilters
        q={q}
        placeholder="Search meals"
        filters={[
          { name: "restaurant", value: restaurantId, allLabel: "All restaurants", options: restaurants },
          {
            name: "state",
            value: state,
            allLabel: "Any status",
            options: [
              { value: "available", label: "Available" },
              { value: "unavailable", label: "Unavailable" },
              { value: "removed", label: "Removed by admin" },
            ],
          },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState icon={UtensilsCrossed} title="No menu items found" />
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Meal</TableHead>
                <TableHead>Restaurant</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="sr-only">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell>
                    <Link href={`/admin/restaurants/${r.restaurantId}/menu`} className="hover:underline">
                      {r.restaurantName}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{r.category ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <Price kobo={r.priceKobo} />
                  </TableCell>
                  <TableCell>
                    {r.isRemoved ? (
                      <StatusPill tone="danger">Removed</StatusPill>
                    ) : r.isAvailable ? (
                      <StatusPill tone="success">Available</StatusPill>
                    ) : (
                      <StatusPill>Unavailable</StatusPill>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/admin/menu/${r.id}`}>Edit</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}
      <Pagination
        page={page}
        hasNext={hasNext}
        params={{ q, state, restaurant: restaurantId }}
        basePath="/admin/menu"
      />
    </>
  );
}
