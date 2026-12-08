import { Suspense } from "react";
import { MapPin } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { AddressForm } from "@/features/account/components/address-form";
import { listAddresses } from "@/features/account/server/addresses";
import { getDeliveryAreas } from "@/features/catalog/delivery";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { requireUser } from "@/lib/dal";
import { deleteAddressAction } from "../actions";

export const metadata = { title: "Addresses" };

export default function AddressesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
      <Addresses />
    </Suspense>
  );
}

async function Addresses() {
  const user = await requireUser("/account/addresses");
  const [addresses, areas] = await Promise.all([listAddresses(user.id), getDeliveryAreas()]);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_26rem] lg:items-start">
      <section className="space-y-3">
        {addresses.length === 0 && (
          <p className="text-muted-foreground">No saved addresses yet. Add one to check out faster.</p>
        )}
        {addresses.map((a) => (
          <details key={a.id} className="group rounded-xl border bg-card p-4">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
              <span className="text-sm">
                <span className="flex items-center gap-2 font-medium">
                  <MapPin className="size-4 text-pepper" aria-hidden="true" /> {a.label}
                  {a.isDefault && (
                    <span className="rounded-full bg-forest-soft px-2 py-0.5 text-xs text-primary">Default</span>
                  )}
                </span>
                <span className="block text-muted-foreground">
                  {a.street}, {a.area}, {a.city} · {a.phone}
                </span>
              </span>
              <span className="text-sm text-primary group-open:hidden">Edit</span>
            </summary>
            <div className="mt-4 border-t pt-4">
              <AddressForm areas={areas} values={a} submitLabel="Update address" />
              <div className="mt-2 flex justify-end">
                <ConfirmAction
                  action={deleteAddressAction}
                  fields={{ id: a.id }}
                  label="Delete"
                  variant="ghost"
                  title="Delete this address?"
                  description="You can add it again any time."
                  confirmLabel="Delete"
                  destructive
                />
              </div>
            </div>
          </details>
        ))}
      </section>
      <section className="rounded-xl border bg-card p-5">
        <h2 className="mb-4 font-sans text-base font-semibold tracking-normal">Add an address</h2>
        <AddressForm areas={areas} />
      </section>
    </div>
  );
}
