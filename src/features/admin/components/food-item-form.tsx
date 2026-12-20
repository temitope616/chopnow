"use client";

import { koboToNaira } from "@/lib/money";
import type { ActionResult } from "../server/action";
import { ActionForm } from "./action-form";
import { CheckboxField, SelectField, SubmitButton, TextAreaField, TextField } from "./form-fields";

type Option = { value: string; label: string };

export type FoodItemFormValues = {
  id?: string;
  name?: string;
  description?: string | null;
  priceKobo?: number;
  compareAtPriceKobo?: number | null;
  menuSectionId?: string | null;
  foodCategoryId?: string | null;
  portionLabel?: string | null;
  isAvailable?: boolean;
  isFeatured?: boolean;
  sortOrder?: number;
  imageUrl?: string | null;
};

export function FoodItemForm({
  action,
  restaurantId,
  sections,
  categories,
  values = {},
  submitLabel,
  showFeatured = true,
  showDeal = false,
}: {
  action: (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>;
  restaurantId: string;
  sections: Option[];
  categories: Option[];
  values?: FoodItemFormValues;
  submitLabel: string;
  /** Featuring is an admin decision; restaurant owners don't see it. */
  showFeatured?: boolean;
  /** Restaurant owners can run a deal: an old price shown crossed out. */
  showDeal?: boolean;
}) {
  return (
    <ActionForm action={action} className="grid gap-4 rounded-xl border bg-card p-5">
      {(pending) => (
        <>
          <input type="hidden" name="restaurantId" value={restaurantId} />
          {values.id && <input type="hidden" name="id" value={values.id} />}
          <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
            <TextField name="name" label="Meal name" defaultValue={values.name} placeholder="Jollof Rice" required />
            <TextField
              name="price"
              label="Price (₦)"
              inputMode="decimal"
              defaultValue={values.priceKobo ? String(koboToNaira(values.priceKobo)) : ""}
              placeholder="4500"
              required
            />
          </div>
          {showDeal && (
            <TextField
              name="wasPrice"
              label="Deal: old price (₦, optional)"
              inputMode="decimal"
              defaultValue={values.compareAtPriceKobo ? String(koboToNaira(values.compareAtPriceKobo)) : ""}
              placeholder="e.g. 5500"
              hint="Fill this in to show a deal: customers see the old price crossed out next to your new price. Leave empty to end the deal."
            />
          )}
          <TextAreaField name="description" label="Description" defaultValue={values.description ?? ""} rows={3} />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              name="menuSectionId"
              label="Menu section"
              options={sections}
              defaultValue={values.menuSectionId ?? undefined}
              placeholder="No section"
            />
            <SelectField
              name="foodCategoryId"
              label="Food category"
              options={categories}
              defaultValue={values.foodCategoryId ?? undefined}
              placeholder="No category"
              hint="Used for homepage categories and filters."
            />
            <TextField
              name="portionLabel"
              label="Portion"
              defaultValue={values.portionLabel ?? ""}
              placeholder="1 plate, 50cl, per pack"
            />
            <TextField
              name="sortOrder"
              label="Position in section"
              type="number"
              min={0}
              max={999}
              defaultValue={values.sortOrder ?? 0}
            />
          </div>
          <TextField
            name="image"
            label="Photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hint={
              values.imageUrl
                ? "Uploading replaces the current photo. JPEG, PNG or WebP, max 4 MB."
                : "A real photo of this dish. JPEG, PNG or WebP, max 4 MB."
            }
          />
          <div className="grid gap-3">
            <CheckboxField name="isAvailable" label="Available to order" defaultChecked={values.isAvailable ?? true} />
            {showFeatured && (
              <CheckboxField
                name="isFeatured"
                label="Featured meal"
                defaultChecked={values.isFeatured}
                hint="Shown in Popular meals on the homepage."
              />
            )}
          </div>
          <div className="flex justify-end">
            <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}
