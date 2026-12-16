import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getRiderRecord } from "@/features/rider/server";
import { getMemberships } from "@/features/vendor/server/access";
import { getCurrentUser } from "@/lib/dal";
import { AccountMenu } from "./account-menu";

export function AuthButtons() {
  return (
    <>
      <Button variant="ghost" asChild className="hidden sm:inline-flex">
        <Link href="/login">Log in</Link>
      </Button>
      <Button asChild className="hidden sm:inline-flex">
        <Link href="/signup">Sign up</Link>
      </Button>
    </>
  );
}

export function MobileAuthButtons() {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Button variant="outline" asChild>
        <Link href="/login">Log in</Link>
      </Button>
      <Button asChild>
        <Link href="/signup">Sign up</Link>
      </Button>
    </div>
  );
}

/** Mobile menu account area: login buttons, or the signed-in user's dashboards. */
export async function MobileAccount() {
  const user = await getCurrentUser();
  if (!user) return <MobileAuthButtons />;
  const [memberships, rider] = await Promise.all([getMemberships(user.id), getRiderRecord(user.id)]);
  return (
    <div className="grid gap-1">
      <p className="px-2 text-sm text-muted-foreground">Signed in as {user.name}</p>
      <Link href="/account/orders" className="block px-2 py-3 text-base font-medium">
        My orders
      </Link>
      <Link href="/account/favourites" className="block px-2 py-3 text-base font-medium">
        Favourites
      </Link>
      {user.role === "admin" && (
        <Link href="/admin" className="block px-2 py-3 text-base font-medium">
          Admin dashboard
        </Link>
      )}
      {memberships.length > 0 && (
        <Link href="/vendor" className="block px-2 py-3 text-base font-medium">
          Restaurant dashboard
        </Link>
      )}
      {rider?.status === "approved" && (
        <Link href="/rider" className="block px-2 py-3 text-base font-medium">
          Rider dashboard
        </Link>
      )}
    </div>
  );
}

/** Reads the session, so render it inside <Suspense fallback={<AuthButtons />}>. */
export async function HeaderAccount() {
  const user = await getCurrentUser();
  if (!user) return <AuthButtons />;
  const [memberships, rider] = await Promise.all([getMemberships(user.id), getRiderRecord(user.id)]);
  return (
    <AccountMenu
      name={user.name}
      email={user.email}
      isAdmin={user.role === "admin"}
      isVendor={memberships.length > 0}
      isRider={rider?.status === "approved"}
    />
  );
}
