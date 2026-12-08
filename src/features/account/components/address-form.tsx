"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { saveAddressAction } from "@/app/(marketing)/account/actions";
import { ActionForm } from "@/features/admin/components/action-form";
import {
  CheckboxField,
  SelectField,
  SubmitButton,
  TextAreaField,
  TextField,
} from "@/features/admin/components/form-fields";

export type AddressValues = {
  id?: string;
  label?: string;
  fullName?: string;
  phone?: string;
  area?: string;
  street?: string;
  directions?: string | null;
  isDefault?: boolean;
};

/** Add or edit a delivery address. Areas are the ones ChopNow delivers to. */
export function AddressForm({
  areas,
  values = {},
  onSaved,
  submitLabel = "Save address",
}: {
  areas: { city: string; area: string }[];
  values?: AddressValues;
  onSaved?: () => void;
  submitLabel?: string;
}) {
  const router = useRouter();
  return (
    <ActionForm
      action={async (prev, fd) => {
        const res = await saveAddressAction(prev, fd);
        if (res.ok) {
          router.refresh();
          if (onSaved) {
            // onSaved usually closes this form, which would unmount it before
            // ActionForm can show its message, so confirm here instead.
            toast.success(res.message ?? "Address saved");
            onSaved();
          }
        }
        return res;
      }}
      className="grid gap-4"
      resetOnSuccess={!values.id}
    >
      {(pending) => (
        <>
          {values.id && <input type="hidden" name="id" value={values.id} />}
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              name="fullName"
              label="Name for delivery"
              defaultValue={values.fullName}
              autoComplete="name"
              required
            />
            <TextField
              name="phone"
              label="Phone number"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              defaultValue={values.phone}
              placeholder="0803 123 4567"
              hint="The rider calls this number when they arrive."
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
            <SelectField
              name="area"
              label="Area"
              defaultValue={values.area}
              placeholder="Choose your area"
              options={areas.map((a) => ({ value: a.area, label: `${a.area}, ${a.city}` }))}
            />
            <TextField name="label" label="Label" defaultValue={values.label} placeholder="Home, Office…" />
          </div>
          <TextField
            name="street"
            label="Street address"
            defaultValue={values.street}
            autoComplete="street-address"
            placeholder="12 Herbert Macaulay Way"
            required
          />
          <TextAreaField
            name="directions"
            label="Directions for the rider (optional)"
            defaultValue={values.directions ?? ""}
            rows={2}
            placeholder="Blue gate opposite the pharmacy, 2nd floor"
          />
          <CheckboxField name="isDefault" label="Use as my default address" defaultChecked={values.isDefault} />
          <div className="flex justify-end">
            <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}
