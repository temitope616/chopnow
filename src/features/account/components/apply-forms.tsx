"use client";

import { applyRestaurant, applyRider, createSupportTicket } from "@/app/(marketing)/apply-actions";
import { ActionForm } from "@/features/admin/components/action-form";
import { SelectField, SubmitButton, TextAreaField, TextField } from "@/features/admin/components/form-fields";

export function RestaurantApplicationForm({ areas }: { areas: { city: string; area: string }[] }) {
  return (
    <ActionForm action={applyRestaurant} className="grid gap-4 rounded-2xl border bg-card p-5 shadow-sm">
      {(pending) => (
        <>
          <TextField name="name" label="Restaurant name" required />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              name="area"
              label="Area"
              placeholder="Choose your area"
              options={areas.map((a) => ({ value: a.area, label: `${a.area}, ${a.city}` }))}
            />
            <TextField name="phone" label="Restaurant phone" type="tel" placeholder="0803 123 4567" required />
          </div>
          <TextField name="street" label="Street address" required />
          <TextField name="cuisine" label="Cuisine (optional)" placeholder="e.g. Yoruba, Grills" />
          <TextAreaField name="description" label="Tell customers about your food (optional)" rows={3} />
          <SubmitButton pending={pending} size="lg">
            Send application
          </SubmitButton>
        </>
      )}
    </ActionForm>
  );
}

export function RiderApplicationForm() {
  return (
    <ActionForm action={applyRider} className="grid gap-4 rounded-2xl border bg-card p-5 shadow-sm">
      {(pending) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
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
            <TextField name="plateNumber" label="Plate number (if any)" placeholder="LSR 123 AB" />
          </div>
          <TextField name="phone" label="Your phone number" type="tel" placeholder="0803 123 4567" required />
          <SubmitButton pending={pending} size="lg">
            Apply to ride
          </SubmitButton>
        </>
      )}
    </ActionForm>
  );
}

export function SupportTicketForm({ orderNumbers }: { orderNumbers: string[] }) {
  return (
    <ActionForm action={createSupportTicket} resetOnSuccess className="grid gap-4 rounded-2xl border bg-card p-5">
      {(pending) => (
        <>
          <TextField name="subject" label="Subject" placeholder="e.g. Missing item in my order" required />
          {orderNumbers.length > 0 && (
            <SelectField
              name="orderNumber"
              label="Which order? (optional)"
              placeholder="Not about a specific order"
              options={orderNumbers.map((n) => ({ value: n, label: n }))}
            />
          )}
          <TextAreaField name="message" label="How can we help?" rows={4} required />
          <SubmitButton pending={pending}>Send message</SubmitButton>
        </>
      )}
    </ActionForm>
  );
}
