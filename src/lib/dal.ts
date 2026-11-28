import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";

/**
 * Data Access Layer: the only place pages and actions read the session.
 * Every admin page AND every admin Server Action calls `requireAdmin()`, so
 * hiding a link is never the only protection. Layouts render in parallel with
 * pages, so a layout check alone would not stop a page from loading data.
 */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

export type SessionUser = { id: string; name: string; email: string; role: string };

export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await getSession();
  if (!session || session.user.banned) return null;
  const { id, name, email, role } = session.user;
  return { id, name, email, role: role ?? "customer" };
}

export async function requireUser(next?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  return user;
}

/** Signed-out visitors go to login; signed-in non-admins get a 404 so the area isn't revealed. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser("/admin");
  if (user.role !== "admin") notFound();
  return user;
}
