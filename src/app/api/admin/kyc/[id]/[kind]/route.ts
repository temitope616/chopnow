import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentUser } from "@/lib/dal";

/** Verification photos. Admins only; never cached or shared. */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/kyc/[id]/[kind]">) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return new Response("Not found", { status: 404 });
  const { id, kind } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id) || (kind !== "selfie" && kind !== "id")) {
    return new Response("Not found", { status: 404 });
  }
  const row = await db.query.vendorVerifications.findFirst({
    where: eq(schema.vendorVerifications.id, id),
    columns: { selfie: true, selfieType: true, idImage: true, idImageType: true },
  });
  const data = kind === "selfie" ? row?.selfie : row?.idImage;
  const type = kind === "selfie" ? row?.selfieType : row?.idImageType;
  if (!data || !type) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": type,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
