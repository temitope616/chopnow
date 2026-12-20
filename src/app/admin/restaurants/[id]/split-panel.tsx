"use client";

import { ActionForm } from "@/features/admin/components/action-form";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { SelectField, SubmitButton, TextField } from "@/features/admin/components/form-fields";
import { connectSplit, disconnectSplit } from "./split-actions";

export function SplitPanel({
  restaurantId,
  enabled,
  connected,
  banks,
}: {
  restaurantId: string;
  enabled: boolean;
  connected: { bank: string; last4: string } | null;
  banks: { value: string; label: string }[];
}) {
  return (
    <section className="mt-8 rounded-xl border bg-card p-5">
      <h2 className="font-sans text-base font-semibold tracking-normal">Paystack Split (automatic payouts)</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        When connected, Paystack sends this restaurant its share of every card payment straight to its bank account.
        ChopNow keeps the commission, delivery and service fees. Cash orders still go through Payouts.
      </p>
      {!enabled ? (
        <p className="mt-4 text-sm">Add your Paystack secret key in Vercel to use this.</p>
      ) : connected ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm">
          <span>
            Connected to <strong>{connected.bank}</strong> ••{connected.last4}
          </span>
          <ConfirmAction
            action={disconnectSplit}
            fields={{ restaurantId }}
            label="Turn off"
            title="Turn off Paystack Split?"
            description="New card payments will go to ChopNow's account, and you'll pay this restaurant through Payouts."
            confirmLabel="Turn off"
            destructive
          />
        </div>
      ) : (
        <ActionForm action={connectSplit} className="mt-4 grid gap-4 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
          {(pending) => (
            <>
              <input type="hidden" name="restaurantId" value={restaurantId} />
              <SelectField name="bankCode" label="Bank" options={banks} placeholder="Choose the bank" />
              <TextField name="accountNumber" label="Account number" inputMode="numeric" maxLength={10} required />
              <SubmitButton pending={pending}>Connect</SubmitButton>
            </>
          )}
        </ActionForm>
      )}
    </section>
  );
}
