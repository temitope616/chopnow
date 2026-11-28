"use client";

import { ActionForm } from "@/features/admin/components/action-form";
import { SelectField, SubmitButton } from "@/features/admin/components/form-fields";
import { assignRider } from "../actions";

export function AssignRiderForm({
  orderId,
  riders,
  currentRiderId,
}: {
  orderId: string;
  riders: { value: string; label: string }[];
  currentRiderId?: string;
}) {
  if (riders.length === 0) {
    return <p className="text-sm text-muted-foreground">No approved riders yet. Approve riders under Riders first.</p>;
  }
  return (
    <ActionForm action={assignRider} className="flex flex-col gap-2 sm:flex-row sm:items-end">
      {(pending) => (
        <>
          <input type="hidden" name="orderId" value={orderId} />
          <SelectField
            name="riderId"
            label="Rider"
            options={riders}
            defaultValue={currentRiderId}
            placeholder="Choose a rider"
            className="flex-1"
          />
          <SubmitButton pending={pending}>{currentRiderId ? "Reassign" : "Assign rider"}</SubmitButton>
        </>
      )}
    </ActionForm>
  );
}
