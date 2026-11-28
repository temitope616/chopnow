import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { Megaphone } from "lucide-react";
import { db, schema } from "@/db";

/**
 * Site-wide announcement set by admins in Settings. Read per request (inside
 * a Suspense boundary) so a change shows up on the next page load.
 */
export async function AnnouncementBar() {
  await connection(); // request-time only: never touches the database during the build
  const settings = await db.query.platformSettings.findFirst({
    columns: { announcement: true, orderingEnabled: true },
    where: eq(schema.platformSettings.id, 1),
  });
  const message = !settings?.orderingEnabled
    ? "Ordering is paused right now. You can still browse menus, and we'll be back shortly."
    : settings.announcement;
  if (!message) return null;
  return (
    <div role="status" className="bg-pepper text-pepper-foreground">
      <p className="mx-auto flex max-w-[1200px] items-center justify-center gap-2 px-4 py-2 text-center text-sm font-medium">
        <Megaphone className="size-4 shrink-0" aria-hidden="true" />
        {message}
      </p>
    </div>
  );
}
