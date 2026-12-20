"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit } from "@/features/admin/server/audit";
import { ActionError, adminAction, zId } from "@/features/admin/server/action";
import { createSubaccount, listBanks, paystackEnabled, resolveAccount } from "@/features/payments/paystack";

const { restaurants, platformSettings } = schema;

/** Connects a restaurant's bank account to Paystack Split. */
export const connectSplit = adminAction(
  z.object({
    restaurantId: zId,
    bankCode: z.string().trim().min(1, "Choose the bank").max(20),
    accountNumber: z
      .string()
      .trim()
      .regex(/^\d{10}$/, "Enter the 10-digit account number"),
  }),
  async ({ restaurantId, bankCode, accountNumber }, admin) => {
    if (!paystackEnabled()) throw new ActionError("Add your Paystack key first.");
    const r = await db.query.restaurants.findFirst({ where: eq(restaurants.id, restaurantId) });
    if (!r) throw new ActionError("Restaurant not found.");
    const bank = (await listBanks()).find((b) => b.code === bankCode);
    if (!bank) throw new ActionError("Choose the bank from the list.");
    let accountName: string;
    try {
      accountName = await resolveAccount(accountNumber, bankCode);
    } catch {
      throw new ActionError("Paystack couldn't find that account. Check the bank and account number.");
    }
    const settings = await db.query.platformSettings.findFirst({ where: eq(platformSettings.id, 1) });
    let code: string;
    try {
      code = await createSubaccount({
        businessName: r.name,
        bankCode,
        accountNumber,
        commissionPercent: (settings?.commissionRateBps ?? 1000) / 100,
      });
    } catch (err) {
      throw new ActionError(`Paystack said: ${(err as Error).message.replace(/^Paystack: /, "")}`);
    }
    await db
      .update(restaurants)
      .set({
        paystackSubaccountCode: code,
        settlementBankName: `${bank.name} · ${accountName}`,
        settlementAccountLast4: accountNumber.slice(-4),
      })
      .where(eq(restaurants.id, restaurantId));
    await audit(admin, {
      action: "split:connect",
      entityType: "restaurant",
      entityId: restaurantId,
      summary: `Connected Paystack Split for ${r.name} (${bank.name} ••${accountNumber.slice(-4)}, ${accountName})`,
    });
    revalidatePath(`/admin/restaurants/${restaurantId}`);
    return { ok: true, message: `Connected: ${accountName}` };
  },
);

export const disconnectSplit = adminAction(z.object({ restaurantId: zId }), async ({ restaurantId }, admin) => {
  const [r] = await db
    .update(restaurants)
    .set({ paystackSubaccountCode: null, settlementBankName: null, settlementAccountLast4: null })
    .where(eq(restaurants.id, restaurantId))
    .returning({ name: restaurants.name });
  if (!r) throw new ActionError("Restaurant not found.");
  await audit(admin, {
    action: "split:disconnect",
    entityType: "restaurant",
    entityId: restaurantId,
    summary: `Turned off Paystack Split for ${r.name}`,
  });
  revalidatePath(`/admin/restaurants/${restaurantId}`);
  return { ok: true, message: "Paystack Split turned off" };
});
