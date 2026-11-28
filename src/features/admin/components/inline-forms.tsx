"use client";

import { ActionForm } from "./action-form";
import { CheckboxField, SubmitButton, TextField } from "./form-fields";
import type { ActionResult } from "../server/action";

type Action = (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>;

export function AddSectionForm({ action, restaurantId }: { action: Action; restaurantId: string }) {
  return (
    <ActionForm
      action={action}
      className="flex flex-col gap-2 sm:flex-row sm:items-end"
      resetOnSuccess
      successMessage="Section added"
    >
      {(pending) => (
        <>
          <input type="hidden" name="restaurantId" value={restaurantId} />
          <TextField name="name" label="New section" placeholder="e.g. Soups" className="flex-1" required />
          <SubmitButton pending={pending} variant="secondary">
            Add section
          </SubmitButton>
        </>
      )}
    </ActionForm>
  );
}

export function AddOptionForm({ action, foodItemId }: { action: Action; foodItemId: string }) {
  return (
    <ActionForm
      action={action}
      className="grid gap-3 rounded-lg border border-dashed p-4"
      resetOnSuccess
      successMessage="Option added"
    >
      {(pending) => (
        <>
          <input type="hidden" name="foodItemId" value={foodItemId} />
          <div className="grid gap-3 sm:grid-cols-3">
            <TextField name="groupName" label="Group" placeholder="Protein" required />
            <TextField name="name" label="Option" placeholder="Peppered turkey" required />
            <TextField name="price" label="Extra cost (₦)" inputMode="decimal" placeholder="0" />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <TextField
                name="maxSelect"
                label="Max picks in group"
                type="number"
                min={1}
                max={10}
                defaultValue={1}
                className="w-40"
              />
              <CheckboxField name="isRequiredGroup" label="Customer must choose" />
            </div>
            <SubmitButton pending={pending} variant="secondary">
              Add option
            </SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}
