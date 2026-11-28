"use client";

import { ActionForm } from "@/features/admin/components/action-form";
import { SelectField, SubmitButton, TextField } from "@/features/admin/components/form-fields";
import { registerRider } from "./actions";

export function RegisterRiderForm() {
  return (
    <ActionForm
      action={registerRider}
      resetOnSuccess
      className="grid gap-3 sm:grid-cols-[1.5fr_1fr_1fr_auto] sm:items-end"
    >
      {(pending) => (
        <>
          <TextField name="email" label="Rider's account email" type="email" required />
          <SelectField
            name="vehicleType"
            label="Vehicle"
            defaultValue="motorcycle"
            options={[
              { value: "motorcycle", label: "Motorcycle" },
              { value: "bicycle", label: "Bicycle" },
              { value: "car", label: "Car" },
            ]}
          />
          <TextField name="plateNumber" label="Plate number" placeholder="LSR 123 AB" />
          <SubmitButton pending={pending}>Register</SubmitButton>
        </>
      )}
    </ActionForm>
  );
}
