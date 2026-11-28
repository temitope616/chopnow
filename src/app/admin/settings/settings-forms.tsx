"use client";

import { ActionForm } from "@/features/admin/components/action-form";
import { CheckboxField, SubmitButton, TextField } from "@/features/admin/components/form-fields";
import { koboToNaira } from "@/lib/money";
import { addCity, createZone, saveDeliveryRates, updatePlatformSettings, updateZone } from "./actions";

const n = (kobo: number) => String(koboToNaira(kobo));

type Settings = {
  businessName: string;
  supportEmail: string | null;
  supportPhone: string | null;
  commissionRateBps: number;
  serviceFeeKobo: number;
  defaultDeliveryFeeKobo: number;
  codEnabled: boolean;
  codMaxOrderKobo: number;
  orderingEnabled: boolean;
  announcement: string | null;
};

export function PlatformSettingsForm({ settings: s }: { settings: Settings }) {
  return (
    <ActionForm action={updatePlatformSettings} className="grid gap-4">
      {(pending) => (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField name="businessName" label="Business name" defaultValue={s.businessName} required />
            <TextField name="supportEmail" label="Support email" type="email" defaultValue={s.supportEmail ?? ""} />
            <TextField name="supportPhone" label="Support phone" type="tel" defaultValue={s.supportPhone ?? ""} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField
              name="commissionPercent"
              label="Restaurant commission (%)"
              type="number"
              step="0.5"
              min={0}
              max={50}
              defaultValue={s.commissionRateBps / 100}
              hint="Taken from each order's food subtotal."
            />
            <TextField
              name="serviceFee"
              label="Service fee per order (₦)"
              inputMode="decimal"
              defaultValue={n(s.serviceFeeKobo)}
            />
            <TextField
              name="defaultDeliveryFee"
              label="Fallback delivery fee (₦)"
              inputMode="decimal"
              defaultValue={n(s.defaultDeliveryFeeKobo)}
              hint="Used when no zone fee matches."
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_1fr] sm:items-end">
            <CheckboxField name="codEnabled" label="Allow cash on delivery" defaultChecked={s.codEnabled} />
            <TextField
              name="codMaxOrder"
              label="Largest cash order (₦)"
              inputMode="decimal"
              defaultValue={n(s.codMaxOrderKobo)}
            />
          </div>
          <CheckboxField
            name="orderingEnabled"
            label="Ordering is open"
            defaultChecked={s.orderingEnabled}
            hint="Untick to pause all new orders (customers can still browse)."
          />
          <TextField
            name="announcement"
            label="Site announcement"
            defaultValue={s.announcement ?? ""}
            placeholder="e.g. Deliveries may be slower today due to rain."
            hint="Shown at the top of the website. Leave empty to hide."
          />
          <div className="flex justify-end">
            <SubmitButton pending={pending}>Save settings</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}

export function AddCityForm() {
  return (
    <ActionForm action={addCity} resetOnSuccess className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      {(pending) => (
        <>
          <TextField name="name" label="City" placeholder="Abuja" required />
          <TextField name="state" label="State" placeholder="FCT" required />
          <SubmitButton pending={pending} variant="secondary">
            Add city
          </SubmitButton>
        </>
      )}
    </ActionForm>
  );
}

export function ZoneForm({ zone, cityId }: { zone?: { id: string; name: string; areas: string[] }; cityId?: string }) {
  return (
    <ActionForm
      action={zone ? updateZone : createZone}
      resetOnSuccess={!zone}
      className="grid gap-3 sm:grid-cols-[12rem_1fr_auto] sm:items-end"
    >
      {(pending) => (
        <>
          {zone ? (
            <input type="hidden" name="id" value={zone.id} />
          ) : (
            <input type="hidden" name="cityId" value={cityId} />
          )}
          <TextField name="name" label="Zone" defaultValue={zone?.name} placeholder="Mainland Central" required />
          <TextField
            name="areas"
            label="Areas (comma separated)"
            defaultValue={zone?.areas.join(", ")}
            placeholder="Yaba, Surulere"
          />
          <SubmitButton pending={pending} variant="secondary">
            {zone ? "Save" : "Add zone"}
          </SubmitButton>
        </>
      )}
    </ActionForm>
  );
}

export function RatesForm({ zones, rates }: { zones: { id: string; name: string }[]; rates: Record<string, number> }) {
  return (
    <ActionForm action={saveDeliveryRates} className="grid gap-4">
      {(pending) => (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <caption className="sr-only">
                Delivery fee in naira from restaurant zone (rows) to customer zone (columns)
              </caption>
              <thead className="bg-muted/60">
                <tr>
                  <th scope="col" className="px-3 py-2 text-left font-medium">
                    From restaurant ↓ / To customer →
                  </th>
                  {zones.map((z) => (
                    <th key={z.id} scope="col" className="px-2 py-2 text-left font-medium whitespace-nowrap">
                      {z.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {zones.map((from) => (
                  <tr key={from.id} className="border-t">
                    <th scope="row" className="px-3 py-2 text-left font-medium whitespace-nowrap">
                      {from.name}
                    </th>
                    {zones.map((to) => {
                      const kobo = rates[`${from.id}:${to.id}`];
                      return (
                        <td key={to.id} className="px-2 py-1.5">
                          <input
                            name={`fee:${from.id}:${to.id}`}
                            defaultValue={kobo !== undefined ? n(kobo) : ""}
                            inputMode="decimal"
                            placeholder="—"
                            aria-label={`Fee from ${from.name} to ${to.name} in naira`}
                            className="h-9 w-24 rounded-md border border-input bg-card px-2 text-right tabular-nums"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-muted-foreground">Empty cells use the fallback delivery fee.</p>
            <SubmitButton pending={pending}>Save delivery fees</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}
