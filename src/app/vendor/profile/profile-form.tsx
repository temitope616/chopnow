"use client";

import type { OpeningHours } from "@/db/schema";
import { ActionForm } from "@/features/admin/components/action-form";
import { SubmitButton, TextAreaField, TextField } from "@/features/admin/components/form-fields";
import { OpeningHoursFields, Section } from "@/features/admin/components/restaurant-form";
import { updateVendorProfile } from "../actions";

type Values = {
  name: string;
  description: string | null;
  area: string;
  street: string;
  phone: string | null;
  email: string | null;
  cuisineTags: string[];
  openingHours: OpeningHours;
  logoUrl: string | null;
  coverUrl: string | null;
};

export function VendorProfileForm({ values, canEdit }: { values: Values; canEdit: boolean }) {
  return (
    <ActionForm action={updateVendorProfile} className="grid gap-6">
      {(pending) => (
        <fieldset disabled={!canEdit} className="grid gap-6 disabled:opacity-70">
          <Section title="About your restaurant">
            <TextField name="name" label="Restaurant name" defaultValue={values.name} required />
            <TextAreaField
              name="description"
              label="Description"
              defaultValue={values.description ?? ""}
              rows={3}
              hint="One or two sentences customers see on your page."
            />
            <TextField
              name="cuisineTags"
              label="Cuisine"
              defaultValue={values.cuisineTags.join(", ")}
              hint="Comma separated, e.g. Yoruba, Swallow and soups"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                name="logo"
                label="Logo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hint={values.logoUrl ? "Uploading replaces your logo. Max 4 MB." : "Square works best. Max 4 MB."}
              />
              <TextField
                name="cover"
                label="Cover photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hint={
                  values.coverUrl ? "Uploading replaces your cover. Max 4 MB." : "A wide photo of your food. Max 4 MB."
                }
              />
            </div>
          </Section>
          <Section title="Address and contact">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField name="area" label="Area" defaultValue={values.area} required />
              <TextField name="street" label="Street address" defaultValue={values.street} required />
              <TextField name="phone" label="Phone" type="tel" defaultValue={values.phone ?? ""} />
              <TextField name="email" label="Email" type="email" defaultValue={values.email ?? ""} />
            </div>
            <p className="text-xs text-muted-foreground">
              Moving to another part of Lagos? Contact ChopNow so we can update your delivery zone.
            </p>
          </Section>
          <Section title="Opening hours (Lagos time)">
            <OpeningHoursFields hours={values.openingHours} />
          </Section>
          {canEdit && (
            <div className="flex justify-end">
              <SubmitButton pending={pending} size="lg">
                Save profile
              </SubmitButton>
            </div>
          )}
        </fieldset>
      )}
    </ActionForm>
  );
}
