"use client";

import { ActionForm } from "@/features/admin/components/action-form";
import type { ActionResult } from "@/features/admin/server/action";
import { CheckboxField, SelectField, SubmitButton, TextField } from "@/features/admin/components/form-fields";
import { createPromo } from "./actions";

export function PromoForm({
  restaurants,
  action = createPromo,
}: {
  /** Omit to hide the restaurant picker (restaurant dashboard: codes are always for that restaurant). */
  restaurants?: { value: string; label: string }[];
  action?: (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>;
}) {
  return (
    <ActionForm action={action} resetOnSuccess className="grid gap-4">
      {(pending) => (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField name="code" label="Code" placeholder="STUDENT10" required className="uppercase" />
            <SelectField
              name="discountType"
              label="Discount type"
              defaultValue="percentage"
              options={[
                { value: "percentage", label: "Percentage (%)" },
                { value: "fixed", label: "Fixed amount (₦)" },
              ]}
            />
            <TextField
              name="value"
              label="Discount"
              placeholder="10 for 10%, or 1000 for ₦1,000"
              inputMode="decimal"
              required
            />
          </div>
          <TextField
            name="description"
            label="Description (shown to customers)"
            placeholder="10% off for students, up to ₦1,500"
          />
          <div className="grid gap-4 sm:grid-cols-4">
            <TextField name="maxDiscount" label="Max discount (₦)" inputMode="decimal" hint="For percentage codes" />
            <TextField name="minOrder" label="Minimum order (₦)" inputMode="decimal" />
            <TextField name="usageLimit" label="Total uses" type="number" min={1} hint="Empty = unlimited" />
            <TextField name="perUserLimit" label="Uses per customer" type="number" min={1} defaultValue={1} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField name="startsAt" label="Starts" type="date" />
            <TextField name="expiresAt" label="Expires" type="date" />
            {restaurants && (
              <SelectField
                name="restaurantId"
                label="Restaurant"
                options={restaurants}
                placeholder="All restaurants (ChopNow pays)"
              />
            )}
          </div>
          <div className="flex items-center justify-between">
            <CheckboxField name="isActive" label="Active now" defaultChecked />
            <SubmitButton pending={pending}>Create promo code</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}
