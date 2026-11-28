"use client";

import { ActionForm } from "@/features/admin/components/action-form";
import { CheckboxField, SubmitButton, TextField } from "@/features/admin/components/form-fields";
import { koboToNaira } from "@/lib/money";
import { updateVendorSettings } from "../actions";

export function VendorSettingsForm({
  prepTimeMin,
  minOrderKobo,
  isOpen,
}: {
  prepTimeMin: number;
  minOrderKobo: number;
  isOpen: boolean;
}) {
  return (
    <ActionForm action={updateVendorSettings} className="grid gap-4 rounded-xl border bg-card p-5">
      {(pending) => (
        <>
          <CheckboxField
            name="isOpen"
            label="Accepting orders"
            defaultChecked={isOpen}
            hint="Customers can order during your opening hours only when this is on."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              name="prepTimeMin"
              label="Usual preparation time (minutes)"
              type="number"
              min={5}
              max={180}
              defaultValue={prepTimeMin}
              hint="Used to show customers how long delivery takes."
              required
            />
            <TextField
              name="minOrder"
              label="Minimum order (₦)"
              inputMode="decimal"
              defaultValue={minOrderKobo ? String(koboToNaira(minOrderKobo)) : ""}
              placeholder="No minimum"
            />
          </div>
          <div className="flex justify-end">
            <SubmitButton pending={pending}>Save settings</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}
