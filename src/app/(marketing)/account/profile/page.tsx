import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { Skeleton } from "@/components/ui/skeleton";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/dal";
import { ProfileForm } from "./profile-form";

export const metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const u = await requireUser("/account/profile");
  const row = await db.query.user.findFirst({
    columns: { name: true, email: true, phone: true },
    where: eq(schema.user.id, u.id),
  });
  return <ProfileForm name={row?.name ?? u.name} email={row?.email ?? u.email} phone={row?.phone ?? ""} />;
}
