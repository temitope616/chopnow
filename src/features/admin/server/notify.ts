import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { sendEmail } from "@/lib/email";

/** In-app notification (and an email, when email is set up) to every admin. Never throws. */
export async function notifyAdmins(title: string, link: string): Promise<void> {
  try {
    const admins = await db
      .select({ id: schema.user.id, email: schema.user.email })
      .from(schema.user)
      .where(eq(schema.user.role, "admin"));
    if (admins.length === 0) return;
    await db
      .insert(schema.notifications)
      .values(admins.map((a) => ({ userId: a.id, type: "admin_alert", title, link })));
    const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    await Promise.allSettled(
      admins.map((a) =>
        sendEmail({ to: a.email, subject: `ChopNow: ${title}`, text: `${title}\n\nOpen: ${site}${link}` }),
      ),
    );
  } catch (err) {
    console.error("notifyAdmins failed", err);
  }
}
