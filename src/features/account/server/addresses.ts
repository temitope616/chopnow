import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { getDeliveryAreas } from "@/features/catalog/delivery";
import { nigerianPhoneSchema } from "@/lib/validation";

const { addresses } = schema;

export const addressFields = z.object({
  label: z.string().trim().max(30).optional(),
  fullName: z.string().trim().min(2, "Enter the name of the person receiving the order").max(80),
  phone: nigerianPhoneSchema,
  area: z.string().trim().min(1, "Choose your area").max(60),
  street: z.string().trim().min(5, "Enter your street address").max(200),
  directions: z.string().trim().max(200).optional(),
  isDefault: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()),
});
export type AddressInput = z.output<typeof addressFields>;

/** Area must be one we deliver to; city and state come from its zone. */
export async function resolveArea(area: string) {
  const match = (await getDeliveryAreas()).find((a) => a.area.toLowerCase() === area.toLowerCase());
  return match ?? null;
}

export async function listAddresses(userId: string) {
  return db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, userId))
    .orderBy(desc(addresses.isDefault), desc(addresses.updatedAt));
}

export async function getOwnAddress(userId: string, id: string) {
  return db.query.addresses.findFirst({ where: and(eq(addresses.id, id), eq(addresses.userId, userId)) });
}

/** Creates or updates an address for this user. Keeps exactly one default. */
export async function saveAddress(userId: string, input: AddressInput, id?: string) {
  const place = await resolveArea(input.area);
  if (!place) throw new Error("We don't deliver to that area yet.");
  const existing = await listAddresses(userId);
  const makeDefault = input.isDefault || existing.length === 0 || (existing.length === 1 && existing[0].id === id);
  const values = {
    label: input.label || "Home",
    fullName: input.fullName,
    phone: input.phone,
    state: place.state,
    city: place.city,
    area: place.area,
    street: input.street,
    directions: input.directions || null,
    isDefault: makeDefault,
  };
  return db.transaction(async (tx) => {
    if (makeDefault) await tx.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, userId));
    if (id) {
      const [row] = await tx
        .update(addresses)
        .set(values)
        .where(and(eq(addresses.id, id), eq(addresses.userId, userId)))
        .returning();
      if (!row) throw new Error("Address not found.");
      return row;
    }
    const [row] = await tx
      .insert(addresses)
      .values({ ...values, userId })
      .returning();
    return row;
  });
}
