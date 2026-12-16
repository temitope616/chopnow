"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { ActionError, customerAction } from "@/features/account/server/action";
import { resolveArea } from "@/features/account/server/addresses";
import { rateLimit } from "@/lib/rate-limit";
import { slugify } from "@/lib/slug";
import { nigerianPhoneSchema } from "@/lib/validation";

const { restaurants, restaurantMembers, deliveryRiders, supportTickets, notifications, user, deliveryZones } = schema;

async function notifyAdmins(title: string, link: string) {
  const admins = await db.select({ id: user.id }).from(user).where(eq(user.role, "admin"));
  if (admins.length)
    await db.insert(notifications).values(admins.map((a) => ({ userId: a.id, type: "application", title, link })));
}

/** Restaurant application: creates the restaurant as "pending review" with the applicant as owner. */
export const applyRestaurant = customerAction(
  z.object({
    name: z.string().trim().min(2, "Enter your restaurant's name").max(120),
    area: z.string().trim().min(1, "Choose your area"),
    street: z.string().trim().min(5, "Enter the street address").max(200),
    phone: nigerianPhoneSchema,
    cuisine: z.string().trim().max(120).optional(),
    description: z.string().trim().max(600).optional(),
  }),
  async (input, u) => {
    await rateLimit(`apply-restaurant:${u.id}`, 3, 3600);
    const place = await resolveArea(input.area);
    if (!place) throw new ActionError("We don't deliver to that area yet.");
    const zone = (await db.select().from(deliveryZones)).find((z) =>
      z.areas.some((a) => a.toLowerCase() === place.area.toLowerCase()),
    );
    const city = await db.query.cities.findFirst({ where: eq(schema.cities.name, place.city) });
    if (!city) throw new ActionError("We don't operate in that city yet.");
    let slug = slugify(input.name);
    if (await db.query.restaurants.findFirst({ where: eq(restaurants.slug, slug) }))
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    await db.transaction(async (tx) => {
      const [r] = await tx
        .insert(restaurants)
        .values({
          slug,
          name: input.name,
          description: input.description || null,
          cityId: city.id,
          zoneId: zone?.id ?? null,
          area: place.area,
          street: input.street,
          phone: input.phone,
          email: u.email,
          status: "pending_review",
          isOpen: false,
          cuisineTags: input.cuisine
            ? input.cuisine
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
        })
        .returning({ id: restaurants.id });
      await tx.insert(restaurantMembers).values({ restaurantId: r.id, userId: u.id, memberRole: "owner" });
    });
    await notifyAdmins(`New restaurant application: ${input.name}`, "/admin/restaurants?status=pending_review");
    revalidatePath("/partner");
    return { ok: true, message: "Application sent! Set up your menu while we review it.", redirectTo: "/vendor" };
  },
);

/** Rider application: a pending rider record for admin approval. */
export const applyRider = customerAction(
  z.object({
    vehicleType: z.enum(["motorcycle", "bicycle", "car"]),
    plateNumber: z.string().trim().max(20).optional(),
    phone: nigerianPhoneSchema,
  }),
  async (input, u) => {
    await rateLimit(`apply-rider:${u.id}`, 3, 3600);
    const existing = await db.query.deliveryRiders.findFirst({ where: eq(deliveryRiders.userId, u.id) });
    if (existing)
      throw new ActionError(
        existing.status === "approved"
          ? "You're already a ChopNow rider."
          : "Your application is already being reviewed.",
      );
    const lagos = await db.query.cities.findFirst();
    await db.transaction(async (tx) => {
      await tx
        .insert(deliveryRiders)
        .values({
          userId: u.id,
          vehicleType: input.vehicleType,
          plateNumber: input.plateNumber || null,
          status: "pending_review",
          cityId: lagos?.id,
        });
      await tx.update(user).set({ phone: input.phone }).where(eq(user.id, u.id));
    });
    await notifyAdmins(`New rider application: ${u.name}`, "/admin/riders");
    revalidatePath("/ride");
    return { ok: true, message: "Application sent! We'll notify you when you're approved." };
  },
);

/** Customer support request, optionally about one of their orders. */
export const createSupportTicket = customerAction(
  z.object({
    subject: z.string().trim().min(3, "Add a short subject").max(120),
    message: z.string().trim().min(10, "Tell us a bit more (at least 10 characters)").max(2000),
    orderNumber: z.string().trim().max(40).optional(),
  }),
  async (input, u) => {
    await rateLimit(`support:${u.id}`, 5, 3600);
    let orderId: string | null = null;
    if (input.orderNumber) {
      const order = await db.query.orders.findFirst({ where: eq(schema.orders.orderNumber, input.orderNumber) });
      if (!order || order.customerId !== u.id) throw new ActionError("We couldn't find that order on your account.");
      orderId = order.id;
    }
    await db.insert(supportTickets).values({ userId: u.id, orderId, subject: input.subject, message: input.message });
    await notifyAdmins(`Support request: ${input.subject}`, "/admin/support");
    revalidatePath("/account/support");
    return { ok: true, message: "Message sent. We'll reply here and in your notifications." };
  },
);
