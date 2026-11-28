"use client";

import { ActionForm } from "@/features/admin/components/action-form";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { SelectField, SubmitButton, TextField } from "@/features/admin/components/form-fields";
import { addRestaurantMember, removeRestaurantMember } from "../actions";

type Member = { id: string; role: "owner" | "staff"; name: string; email: string };

export function MembersPanel({ restaurantId, members }: { restaurantId: string; members: Member[] }) {
  return (
    <section className="mt-8 rounded-xl border bg-card p-5">
      <h2 className="font-sans text-base font-semibold tracking-normal">Restaurant team</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        People who can manage this restaurant&apos;s menu and orders from the restaurant dashboard.
      </p>

      {members.length > 0 ? (
        <ul className="mt-4 divide-y rounded-lg border">
          {members.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{m.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {m.email} · {m.role}
                </p>
              </div>
              <ConfirmAction
                action={removeRestaurantMember}
                fields={{ id: m.id, restaurantId }}
                label="Remove"
                variant="ghost"
                title={`Remove ${m.name}?`}
                description="They lose access to this restaurant's dashboard."
                confirmLabel="Remove"
                destructive
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">No team members yet.</p>
      )}

      <ActionForm
        action={addRestaurantMember}
        className="mt-4 grid gap-3 sm:grid-cols-[1fr_9rem_auto] sm:items-end"
        resetOnSuccess
      >
        {(pending) => (
          <>
            <input type="hidden" name="restaurantId" value={restaurantId} />
            <TextField name="email" label="Account email" type="email" placeholder="owner@example.com" required />
            <SelectField
              name="memberRole"
              label="Role"
              defaultValue="owner"
              options={[
                { value: "owner", label: "Owner" },
                { value: "staff", label: "Staff" },
              ]}
            />
            <SubmitButton pending={pending}>Add</SubmitButton>
          </>
        )}
      </ActionForm>
    </section>
  );
}
