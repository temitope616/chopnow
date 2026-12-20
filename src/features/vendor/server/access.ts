import "server-only";
import { asc, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { db, schema } from "@/db";
import { getCurrentUser, requireUser, type SessionUser } from "@/lib/dal";

const { restaurantMembers, restaurants } = schema;

/** Cookie remembering which restaurant a multi-restaurant member is managing. */
export const VENDOR_COOKIE = "chopnow_vendor";

export type VendorContext = {
  user: SessionUser;
  restaurant: {
    id: string;
    name: string;
    slug: string;
    status: (typeof restaurants.status.enumValues)[number];
    isOpen: boolean;
    isDemo: boolean;
    kycStatus: (typeof restaurants.kycStatus.enumValues)[number];
  };
  memberRole: "owner" | "staff";
  memberships: { id: string; name: string }[];
};

export const getMemberships = cache(async (userId: string) =>
  db
    .select({
      id: restaurants.id,
      name: restaurants.name,
      slug: restaurants.slug,
      status: restaurants.status,
      isOpen: restaurants.isOpen,
      isDemo: restaurants.isDemo,
      kycStatus: restaurants.kycStatus,
      memberRole: restaurantMembers.memberRole,
    })
    .from(restaurantMembers)
    .innerJoin(restaurants, eq(restaurants.id, restaurantMembers.restaurantId))
    .where(eq(restaurantMembers.userId, userId))
    .orderBy(asc(restaurants.name)),
);

/** For headers and menus: does this signed-in user manage any restaurant? */
export async function hasVendorAccess(): Promise<boolean> {
  const user = await getCurrentUser();
  return user ? (await getMemberships(user.id)).length > 0 : false;
}

/**
 * The restaurant the signed-in user is managing, or null if they aren't on
 * any restaurant's team. Every vendor page and action goes through this, and
 * every query is then scoped to `restaurant.id`.
 */
export const getVendorContext = cache(async (): Promise<VendorContext | null> => {
  const user = await requireUser("/vendor");
  const memberships = await getMemberships(user.id);
  if (memberships.length === 0) return null;
  const chosen = (await cookies()).get(VENDOR_COOKIE)?.value;
  const current = memberships.find((m) => m.id === chosen) ?? memberships[0];
  const { memberRole, ...restaurant } = current;
  return { user, restaurant, memberRole, memberships: memberships.map((m) => ({ id: m.id, name: m.name })) };
});

/** For actions: a caller who manages no restaurant gets a 404, like any non-member. */
export async function requireVendor(): Promise<VendorContext> {
  const ctx = await getVendorContext();
  if (!ctx) notFound();
  return ctx;
}
