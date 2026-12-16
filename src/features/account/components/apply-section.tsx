import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getDeliveryAreas } from "@/features/catalog/delivery";
import { getRiderRecord } from "@/features/rider/server";
import { getMemberships } from "@/features/vendor/server/access";
import { getCurrentUser } from "@/lib/dal";
import { RestaurantApplicationForm, RiderApplicationForm } from "./apply-forms";

function SignInFirst({ next }: { next: string }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm">Create a free ChopNow account (or log in) to apply. It takes a minute.</p>
      <div className="flex gap-2">
        <Button variant="outline" asChild>
          <Link href={`/login?next=${next}`}>Log in</Link>
        </Button>
        <Button asChild>
          <Link href="/signup">Sign up</Link>
        </Button>
      </div>
    </div>
  );
}

/** Restaurant application, or a link to the dashboard for existing partners. Render in <Suspense>. */
export async function RestaurantApply() {
  const u = await getCurrentUser();
  if (!u) return <SignInFirst next="/partner" />;
  if ((await getMemberships(u.id)).length > 0) {
    return (
      <Button asChild size="lg">
        <Link href="/vendor">Go to your restaurant dashboard</Link>
      </Button>
    );
  }
  return <RestaurantApplicationForm areas={await getDeliveryAreas()} />;
}

/** Rider application, or the application's status. Render in <Suspense>. */
export async function RiderApply() {
  const u = await getCurrentUser();
  if (!u) return <SignInFirst next="/ride" />;
  const rider = await getRiderRecord(u.id);
  if (rider) {
    return rider.status === "approved" ? (
      <Button asChild size="lg">
        <Link href="/rider">Go to your rider dashboard</Link>
      </Button>
    ) : (
      <p className="rounded-2xl border bg-card p-5 text-sm">
        {rider.status === "suspended"
          ? "Your rider account is suspended. Contact support."
          : "Thanks! Your application is being reviewed. We'll notify you."}
      </p>
    );
  }
  return <RiderApplicationForm />;
}
