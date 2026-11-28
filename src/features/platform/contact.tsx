import { connection } from "next/server";
import { Mail, Phone } from "lucide-react";
import { db } from "@/db";

/** Support contact details from admin Settings, read per request. */
export async function ContactDetails({ fallback }: { fallback: string }) {
  await connection();
  const s = await db.query.platformSettings.findFirst({ columns: { supportEmail: true, supportPhone: true } });
  if (!s?.supportEmail && !s?.supportPhone) return <p className="text-muted-foreground">{fallback}</p>;
  return (
    <ul className="space-y-2">
      {s.supportEmail && (
        <li>
          <a
            href={`mailto:${s.supportEmail}`}
            className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
          >
            <Mail className="size-4" aria-hidden="true" /> {s.supportEmail}
          </a>
        </li>
      )}
      {s.supportPhone && (
        <li>
          <a
            href={`tel:${s.supportPhone.replace(/\s/g, "")}`}
            className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
          >
            <Phone className="size-4" aria-hidden="true" /> {s.supportPhone}
          </a>
        </li>
      )}
    </ul>
  );
}
