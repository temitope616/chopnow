"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { notifyAdmins } from "@/features/admin/server/notify";
import { ActionError, vendorAction } from "@/features/vendor/server/action";
import { ID_TYPES, readPhoto } from "@/features/vendor/server/kyc";
import { rateLimit } from "@/lib/rate-limit";
import { nigerianPhoneSchema } from "@/lib/validation";

const { vendorVerifications, restaurants } = schema;

/**
 * The restaurant owner sends their identity details for review. Photos are
 * stored in the database and only admins can see them.
 */
export const submitVerification = vendorAction(
  z.object({
    whatsapp: nigerianPhoneSchema,
    idType: z.enum(ID_TYPES, "Choose an ID type"),
    idNumber: z.string().trim().min(5, "Enter the ID number").max(30),
    selfie: z.instanceof(File, { message: "Take a live selfie" }),
    idImage: z.instanceof(File, { message: "Add a photo of your ID" }),
  }),
  async (input, ctx) => {
    if (ctx.memberRole !== "owner") throw new ActionError("Only the restaurant owner can verify the restaurant.");
    if (ctx.restaurant.kycStatus === "verified") throw new ActionError("This restaurant is already verified.");
    if (ctx.restaurant.kycStatus === "pending") throw new ActionError("Your details are already being reviewed.");
    if (input.idType === "NIN" && !/^\d{11}$/.test(input.idNumber)) throw new ActionError("A NIN is 11 digits.");
    await rateLimit(`kyc:${ctx.user.id}`, 5, 3600);
    const selfie = await readPhoto(input.selfie, "a live selfie");
    const idImage = await readPhoto(input.idImage, "a photo of your ID");

    await db.transaction(async (tx) => {
      await tx.insert(vendorVerifications).values({
        restaurantId: ctx.restaurant.id,
        userId: ctx.user.id,
        whatsapp: input.whatsapp,
        idType: input.idType,
        idNumber: input.idNumber,
        selfie: selfie.data,
        selfieType: selfie.type,
        idImage: idImage.data,
        idImageType: idImage.type,
        status: "pending",
      });
      const moved = await tx
        .update(restaurants)
        .set({ kycStatus: "pending" })
        .where(and(eq(restaurants.id, ctx.restaurant.id), eq(restaurants.kycStatus, ctx.restaurant.kycStatus)))
        .returning({ id: restaurants.id });
      if (moved.length === 0) throw new ActionError("Your details were just sent. Refresh the page.");
    });
    await notifyAdmins(`Vendor verification to review: ${ctx.restaurant.name}`, "/admin/verifications");
    revalidatePath("/vendor", "layout");
    return { ok: true, message: "Sent! We'll review your details shortly." };
  },
);
