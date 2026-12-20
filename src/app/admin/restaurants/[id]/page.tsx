import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { RestaurantForm } from "@/features/admin/components/restaurant-form";
import { RestaurantStatusBadge } from "@/features/admin/components/restaurant-status";
import { getRestaurant, getRestaurantMembers, getZoneOptions } from "@/features/admin/server/restaurants";
import { requireAdmin } from "@/lib/dal";
import { deleteRestaurant, setRestaurantStatus, updateRestaurant } from "../actions";
import { MembersPanel } from "./members-panel";
import { SplitPanel } from "./split-panel";
import { listBanks, paystackEnabled } from "@/features/payments/paystack";

export const metadata = { title: "Manage restaurant" };

export default async function ManageRestaurantPage({ params }: PageProps<"/admin/restaurants/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [restaurant, zones, members] = await Promise.all([
    getRestaurant(id),
    getZoneOptions(),
    getRestaurantMembers(id),
  ]);
  if (!restaurant) notFound();
  const splitOn = paystackEnabled();
  const banks = splitOn ? await listBanks().catch(() => []) : [];

  const statusButtons = (
    <div className="flex flex-wrap gap-2">
      {restaurant.status !== "approved" && (
        <ConfirmAction
          action={setRestaurantStatus}
          fields={{ id, status: "approved" }}
          label="Approve"
          variant="default"
          title={`Approve ${restaurant.name}?`}
          description="The restaurant becomes visible to customers and can receive orders."
          confirmLabel="Approve"
        />
      )}
      {restaurant.status === "pending_review" && (
        <ConfirmAction
          action={setRestaurantStatus}
          fields={{ id, status: "rejected" }}
          label="Reject"
          title={`Reject ${restaurant.name}?`}
          description="The application is declined. The reason is kept on record."
          reason={{ label: "Reason for rejecting", required: true }}
          confirmLabel="Reject"
          destructive
        />
      )}
      {restaurant.status === "approved" && (
        <ConfirmAction
          action={setRestaurantStatus}
          fields={{ id, status: "suspended" }}
          label="Suspend"
          title={`Suspend ${restaurant.name}?`}
          description="The restaurant is hidden from customers and can't receive new orders until reapproved."
          reason={{ label: "Reason for suspending", required: true }}
          confirmLabel="Suspend"
          destructive
        />
      )}
    </div>
  );

  return (
    <div className="max-w-3xl">
      <DashboardPageHeader
        title={restaurant.name}
        description={`${restaurant.area} · /restaurants/${restaurant.slug}`}
        actions={
          <Button variant="outline" asChild>
            <Link href={`/admin/restaurants/${id}/menu`}>Edit menu</Link>
          </Button>
        }
      />

      <section className="mb-6 flex flex-col gap-3 rounded-xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <RestaurantStatusBadge status={restaurant.status} />
          {restaurant.statusReason && (
            <p className="text-sm text-muted-foreground">Reason: {restaurant.statusReason}</p>
          )}
        </div>
        {statusButtons}
      </section>

      <RestaurantForm action={updateRestaurant} zones={zones} values={restaurant} submitLabel="Save changes" />

      <MembersPanel restaurantId={id} members={members} />

      <p className="mt-8 text-sm">
        Owner verification: <strong>{restaurant.isDemo ? "not needed (demo)" : restaurant.kycStatus}</strong>
        {restaurant.kycStatus === "pending" && (
          <>
            {" "}
            ·{" "}
            <Link href="/admin/verifications" className="text-primary hover:underline">
              Review it
            </Link>
          </>
        )}
      </p>

      <SplitPanel
        restaurantId={id}
        enabled={splitOn}
        connected={
          restaurant.paystackSubaccountCode
            ? { bank: restaurant.settlementBankName ?? "Bank account", last4: restaurant.settlementAccountLast4 ?? "" }
            : null
        }
        banks={banks.map((b) => ({ value: b.code, label: b.name }))}
      />

      <section className="mt-8 rounded-xl border border-destructive/30 bg-card p-5">
        <h2 className="font-sans text-base font-semibold tracking-normal">Delete restaurant</h2>
        <p className="mt-1 mb-3 text-sm text-muted-foreground">
          Only possible when the restaurant has no orders. Otherwise, suspend it.
        </p>
        <ConfirmAction
          action={deleteRestaurant}
          fields={{ id }}
          label="Delete restaurant"
          variant="destructive"
          title={`Delete ${restaurant.name}?`}
          description="This permanently removes the restaurant, its menu and team access. It can't be undone."
          confirmLabel="Delete"
          destructive
        />
      </section>
    </div>
  );
}
