"use client";

import { ActionForm } from "@/features/admin/components/action-form";
import { SelectField, SubmitButton, TextAreaField } from "@/features/admin/components/form-fields";
import { replyToTicket } from "./actions";

export function TicketReplyForm({ id, status, reply }: { id: string; status: string; reply: string | null }) {
  return (
    <ActionForm action={replyToTicket} className="mt-3 grid gap-3">
      {(pending) => (
        <>
          <input type="hidden" name="id" value={id} />
          <TextAreaField name="reply" label="Reply to customer" defaultValue={reply ?? ""} rows={3} />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <SelectField
              name="status"
              label="Status"
              defaultValue={status}
              className="sm:w-48"
              options={[
                { value: "open", label: "Open" },
                { value: "in_progress", label: "In progress" },
                { value: "resolved", label: "Resolved" },
                { value: "closed", label: "Closed" },
              ]}
            />
            <SubmitButton pending={pending}>Save</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}
