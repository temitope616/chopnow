"use client";

import { ActionForm } from "@/features/admin/components/action-form";
import { SubmitButton, TextField } from "@/features/admin/components/form-fields";
import { updateProfileAction } from "../actions";

export function ProfileForm({ name, email, phone }: { name: string; email: string; phone: string }) {
  return (
    <ActionForm action={updateProfileAction} className="grid max-w-lg gap-4 rounded-xl border bg-card p-5">
      {(pending) => (
        <>
          <TextField name="name" label="Full name" defaultValue={name} autoComplete="name" required />
          <TextField
            name="email"
            label="Email"
            defaultValue={email}
            disabled
            hint="Contact support to change your email."
          />
          <TextField
            name="phone"
            label="Phone number"
            type="tel"
            defaultValue={phone}
            placeholder="0803 123 4567"
            autoComplete="tel"
          />
          <div className="flex justify-end">
            <SubmitButton pending={pending}>Save profile</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}
