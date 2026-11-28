"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit } from "@/features/admin/server/audit";
import {
  ActionError,
  adminAction,
  zBool,
  zId,
  zNairaToKobo,
  zOptionalText,
  zTagList,
  zText,
} from "@/features/admin/server/action";
import { slugify } from "@/lib/slug";

const { platformSettings, deliveryZones, deliveryRates, cities } = schema;

export const updatePlatformSettings = adminAction(
  z.object({
    businessName: zText(80).min(2),
    supportEmail: z.email("Enter a valid email").optional(),
    supportPhone: zOptionalText(30),
    commissionPercent: z.coerce.number().min(0, "Can't be negative").max(50, "Keep commission at 50% or less"),
    serviceFee: zNairaToKobo,
    defaultDeliveryFee: zNairaToKobo,
    codEnabled: zBool,
    codMaxOrder: zNairaToKobo,
    orderingEnabled: zBool,
    announcement: zOptionalText(200),
  }),
  async (input, admin) => {
    const before = await db.query.platformSettings.findFirst();
    const values = {
      businessName: input.businessName,
      supportEmail: input.supportEmail ?? null,
      supportPhone: input.supportPhone ?? null,
      commissionRateBps: Math.round(input.commissionPercent * 100),
      serviceFeeKobo: input.serviceFee,
      defaultDeliveryFeeKobo: input.defaultDeliveryFee,
      codEnabled: input.codEnabled,
      codMaxOrderKobo: input.codMaxOrder,
      orderingEnabled: input.orderingEnabled,
      announcement: input.announcement ?? null,
      updatedBy: admin.id,
    };
    const [after] = await db
      .insert(platformSettings)
      .values({ id: 1, ...values })
      .onConflictDoUpdate({ target: platformSettings.id, set: values })
      .returning();
    await audit(admin, {
      action: "update",
      entityType: "platform_settings",
      entityId: "1",
      summary: "Updated platform settings",
      before,
      after,
    });
    revalidatePath("/admin/settings");
    return { ok: true, message: "Settings saved. New orders use these values." };
  },
);

export const addCity = adminAction(
  z.object({ name: zText(60).min(2, "Enter the city"), state: zText(60).min(2, "Enter the state") }),
  async ({ name, state }, admin) => {
    const [row] = await db
      .insert(cities)
      .values({ name, state, slug: slugify(name) })
      .returning();
    await audit(admin, { action: "create", entityType: "city", entityId: row.id, summary: `Added city ${name}` });
    revalidatePath("/admin/settings");
    return { ok: true, message: `${name} added. Add its delivery zones next.` };
  },
);

export const setCityActive = adminAction(z.object({ id: zId, active: zBool }), async ({ id, active }, admin) => {
  const [row] = await db.update(cities).set({ isActive: active }).where(eq(cities.id, id)).returning();
  if (!row) throw new ActionError("City not found.");
  await audit(admin, {
    action: active ? "activate" : "deactivate",
    entityType: "city",
    entityId: id,
    summary: `${active ? "Opened" : "Paused"} ${row.name}`,
  });
  revalidatePath("/admin/settings");
  return { ok: true, message: active ? `${row.name} is live` : `${row.name} paused` };
});

const zoneFields = z.object({ name: zText(60).min(2, "Enter a zone name"), areas: zTagList });

export const createZone = adminAction(zoneFields.extend({ cityId: zId }), async ({ cityId, name, areas }, admin) => {
  const [row] = await db.insert(deliveryZones).values({ cityId, name, areas }).returning();
  await audit(admin, {
    action: "create",
    entityType: "delivery_zone",
    entityId: row.id,
    summary: `Added zone ${name}`,
  });
  revalidatePath("/admin/settings");
  return { ok: true, message: "Zone added. Set its delivery fees in the table below." };
});

export const updateZone = adminAction(zoneFields.extend({ id: zId }), async ({ id, name, areas }, admin) => {
  const [row] = await db.update(deliveryZones).set({ name, areas }).where(eq(deliveryZones.id, id)).returning();
  if (!row) throw new ActionError("Zone not found.");
  await audit(admin, { action: "update", entityType: "delivery_zone", entityId: id, summary: `Updated zone ${name}` });
  revalidatePath("/admin/settings");
  return { ok: true, message: "Zone saved" };
});

export const deleteZone = adminAction(z.object({ id: zId }), async ({ id }, admin) => {
  const inUse = await db.query.restaurants.findFirst({ where: eq(schema.restaurants.zoneId, id) });
  if (inUse) throw new ActionError("Restaurants are in this zone. Move them to another zone first.");
  const [row] = await db.delete(deliveryZones).where(eq(deliveryZones.id, id)).returning();
  if (!row) throw new ActionError("Zone not found.");
  await audit(admin, {
    action: "delete",
    entityType: "delivery_zone",
    entityId: id,
    summary: `Deleted zone ${row.name}`,
  });
  revalidatePath("/admin/settings");
  return { ok: true, message: "Zone deleted" };
});

/** Saves the whole fee table. Field names are `fee:<fromZoneId>:<toZoneId>` with a naira value. */
export const saveDeliveryRates = adminAction(z.record(z.string(), z.unknown()), async (raw, admin) => {
  const entries = Object.entries(raw).filter(([k]) => k.startsWith("fee:"));
  const parsed: { fromZoneId: string; toZoneId: string; feeKobo: number }[] = [];
  for (const [key, value] of entries) {
    const [, fromZoneId, toZoneId] = key.split(":");
    const fee = zNairaToKobo.safeParse(String(value));
    if (!zId.safeParse(fromZoneId).success || !zId.safeParse(toZoneId).success) continue;
    if (!fee.success) throw new ActionError("Every fee must be an amount in naira, e.g. 1500.");
    parsed.push({ fromZoneId, toZoneId, feeKobo: fee.data });
  }
  await db.transaction(async (tx) => {
    for (const r of parsed) {
      await tx
        .insert(deliveryRates)
        .values(r)
        .onConflictDoUpdate({
          target: [deliveryRates.fromZoneId, deliveryRates.toZoneId],
          set: { feeKobo: r.feeKobo },
        });
    }
  });
  await audit(admin, {
    action: "update",
    entityType: "delivery_rates",
    summary: `Updated ${parsed.length} delivery fees`,
  });
  revalidatePath("/admin/settings");
  return { ok: true, message: "Delivery fees saved" };
});
