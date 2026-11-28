import Link from "next/link";
import { Store } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ListFilters, Pagination, TableCard, pageFromParams, str } from "@/features/admin/components/list-tools";
import { RESTAURANT_STATUS_OPTIONS, RestaurantStatusBadge } from "@/features/admin/components/restaurant-status";
import { listRestaurants } from "@/features/admin/server/restaurants";
import { requireAdmin } from "@/lib/dal";

export const metadata = { title: "Restaurants" };

export default async function AdminRestaurantsPage({ searchParams }: PageProps<"/admin/restaurants">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = str(sp.q);
  const status = str(sp.status);
  const page = pageFromParams(sp.page);
  const { rows, hasNext } = await listRestaurants({ q, status, page });

  return (
    <>
      <DashboardPageHeader
        title="Restaurants"
        description="Approve, edit, feature or suspend restaurants, and manage their menus."
        actions={
          <Button asChild>
            <Link href="/admin/restaurants/new">Add restaurant</Link>
          </Button>
        }
      />
      <ListFilters
        q={q}
        placeholder="Search by name or area"
        filters={[{ name: "status", value: status, allLabel: "All statuses", options: RESTAURANT_STATUS_OPTIONS }]}
      />
      {rows.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No restaurants found"
          description="Try a different search, or add a restaurant."
        />
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Restaurant</TableHead>
                <TableHead>Area</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Menu items</TableHead>
                <TableHead>Flags</TableHead>
                <TableHead className="sr-only">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">
                    <Link href={`/admin/restaurants/${r.id}`} className="hover:underline">
                      {r.name}
                    </Link>
                  </TableCell>
                  <TableCell>{r.area}</TableCell>
                  <TableCell>
                    <RestaurantStatusBadge status={r.status} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{r.items}</TableCell>
                  <TableCell className="space-x-1 text-xs text-muted-foreground">
                    {r.isDemo && <span>Demo</span>}
                    {r.isFeatured && <span>· Featured</span>}
                    {!r.isOpen && <span>· Closed</span>}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/admin/restaurants/${r.id}/menu`}>Menu</Link>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/admin/restaurants/${r.id}`}>Manage</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}
      <Pagination page={page} hasNext={hasNext} params={{ q, status }} basePath="/admin/restaurants" />
    </>
  );
}
