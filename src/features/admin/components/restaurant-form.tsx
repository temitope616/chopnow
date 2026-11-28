"use client";

import type { OpeningHours } from "@/db/schema";
import { koboToNaira } from "@/lib/money";
import { WEEKDAYS } from "../opening-hours";
import type { ActionResult } from "../server/action";
import { ActionForm } from "./action-form";
import { CheckboxField, SelectField, SubmitButton, TextAreaField, TextField } from "./form-fields";

export type RestaurantFormValues = {
  id?: string;
  name?: string;
  slug?: string;
  description?: string | null;
  zoneId?: string | null;
  area?: string;
  street?: string;
  phone?: string | null;
  email?: string | null;
  cuisineTags?: string[];
  prepTimeMin?: number;
  minOrderKobo?: number;
  isOpen?: boolean;
  isFeatured?: boolean;
  isDemo?: boolean;
  openingHours?: OpeningHours;
  logoUrl?: string | null;
  coverUrl?: string | null;
};

type Props = {
  action: (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>;
  zones: { id: string; name: string; city: string }[];
  values?: RestaurantFormValues;
  submitLabel: string;
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-4 rounded-xl border bg-card p-5">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

export function RestaurantForm({ action, zones, values = {}, submitLabel }: Props) {
  const hours = values.openingHours ?? {};
  return (
    <ActionForm action={action} className="grid gap-6">
      {(pending) => (
        <>
          {values.id && <input type="hidden" name="id" value={values.id} />}

          <Section title="Profile">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField name="name" label="Restaurant name" defaultValue={values.name} required />
              <TextField
                name="slug"
                label="Web address"
                defaultValue={values.slug}
                hint="chopnow.ng/restaurants/… Leave empty to generate from the name."
              />
            </div>
            <TextAreaField name="description" label="Description" defaultValue={values.description ?? ""} rows={3} />
            <TextField
              name="cuisineTags"
              label="Cuisine tags"
              defaultValue={values.cuisineTags?.join(", ")}
              hint="Comma separated, e.g. Yoruba, Swallow and soups"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                name="logo"
                label="Logo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hint={
                  values.logoUrl ? "Uploading replaces the current logo. Max 4 MB." : "JPEG, PNG or WebP, max 4 MB."
                }
              />
              <TextField
                name="cover"
                label="Cover photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hint={
                  values.coverUrl ? "Uploading replaces the current cover. Max 4 MB." : "Wide food photo, max 4 MB."
                }
              />
            </div>
          </Section>

          <Section title="Location and contact">
            <SelectField
              name="zoneId"
              label="Delivery zone"
              defaultValue={values.zoneId ?? undefined}
              placeholder="Select a zone"
              options={zones.map((z) => ({ value: z.id, label: `${z.city}: ${z.name}` }))}
              hint="Used to work out delivery fees."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField name="area" label="Area" defaultValue={values.area} placeholder="Yaba" required />
              <TextField name="street" label="Street address" defaultValue={values.street} required />
              <TextField name="phone" label="Phone" type="tel" defaultValue={values.phone ?? ""} />
              <TextField name="email" label="Email" type="email" defaultValue={values.email ?? ""} />
            </div>
          </Section>

          <Section title="Operations">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                name="prepTimeMin"
                label="Preparation time (minutes)"
                type="number"
                min={5}
                max={180}
                defaultValue={values.prepTimeMin ?? 25}
                required
              />
              <TextField
                name="minOrder"
                label="Minimum order (₦)"
                inputMode="decimal"
                defaultValue={values.minOrderKobo ? String(koboToNaira(values.minOrderKobo)) : ""}
                placeholder="0"
              />
            </div>
            <div className="grid gap-3">
              <CheckboxField
                name="isOpen"
                label="Accepting orders"
                defaultChecked={values.isOpen ?? true}
                hint="Untick to close the restaurant temporarily."
              />
              <CheckboxField
                name="isFeatured"
                label="Featured"
                defaultChecked={values.isFeatured}
                hint="Shown first on the homepage and in search, marked Featured."
              />
              <CheckboxField
                name="isDemo"
                label="Demo restaurant"
                defaultChecked={values.isDemo}
                hint="Shows a 'Demo restaurant' badge. Untick only for real, onboarded businesses."
              />
            </div>
          </Section>

          <Section title="Opening hours (Lagos time)">
            <div className="grid gap-2">
              {WEEKDAYS.map(([day, label]) => {
                const h = hours[day];
                return (
                  <div
                    key={day}
                    className="grid grid-cols-[6rem_1fr_1fr] items-center gap-2 sm:grid-cols-[8rem_9rem_9rem_auto]"
                  >
                    <span className="text-sm font-medium">{label}</span>
                    <input
                      type="time"
                      name={`hours_${day}_open`}
                      defaultValue={h?.open ?? "09:00"}
                      aria-label={`${label} opening time`}
                      className="h-10 rounded-md border border-input bg-card px-2 text-sm"
                    />
                    <input
                      type="time"
                      name={`hours_${day}_close`}
                      defaultValue={h?.close ?? "21:00"}
                      aria-label={`${label} closing time`}
                      className="h-10 rounded-md border border-input bg-card px-2 text-sm"
                    />
                    <label className="col-span-3 flex items-center gap-2 text-sm text-muted-foreground sm:col-span-1">
                      <input
                        type="checkbox"
                        name={`hours_${day}_closed`}
                        defaultChecked={values.openingHours ? !h : false}
                        className="size-4 accent-[var(--primary)]"
                      />
                      Closed
                    </label>
                  </div>
                );
              })}
            </div>
          </Section>

          <div className="flex justify-end">
            <SubmitButton pending={pending} size="lg">
              {submitLabel}
            </SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}
