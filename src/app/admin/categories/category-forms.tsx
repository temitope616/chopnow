"use client";

import { ActionForm } from "@/features/admin/components/action-form";
import { CheckboxField, SubmitButton, TextField } from "@/features/admin/components/form-fields";
import { createCategory, updateCategory } from "./actions";

type Category = { id: string; name: string; description: string | null; sortOrder: number; isActive: boolean };

export function CategoryRowForm({ category }: { category: Category }) {
  return (
    <ActionForm action={updateCategory} className="grid gap-3 sm:grid-cols-[1fr_1.5fr_6rem_auto_auto] sm:items-end">
      {(pending) => (
        <>
          <input type="hidden" name="id" value={category.id} />
          <TextField name="name" label="Name" defaultValue={category.name} required />
          <TextField name="description" label="Description" defaultValue={category.description ?? ""} />
          <TextField name="sortOrder" label="Order" type="number" min={0} defaultValue={category.sortOrder} />
          <div className="pb-2.5">
            <CheckboxField name="isActive" label="Visible" defaultChecked={category.isActive} />
          </div>
          <SubmitButton pending={pending} variant="secondary">
            Save
          </SubmitButton>
        </>
      )}
    </ActionForm>
  );
}

export function NewCategoryForm({ nextOrder }: { nextOrder: number }) {
  return (
    <ActionForm
      action={createCategory}
      resetOnSuccess
      className="grid gap-3 sm:grid-cols-[1fr_1.5fr_6rem_auto_auto] sm:items-end"
    >
      {(pending) => (
        <>
          <TextField name="name" label="Name" placeholder="Soups" required />
          <TextField name="description" label="Description" />
          <TextField name="sortOrder" label="Order" type="number" min={0} defaultValue={nextOrder} />
          <div className="pb-2.5">
            <CheckboxField name="isActive" label="Visible" defaultChecked />
          </div>
          <SubmitButton pending={pending}>Add</SubmitButton>
        </>
      )}
    </ActionForm>
  );
}
