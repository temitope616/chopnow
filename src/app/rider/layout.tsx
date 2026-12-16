import type { Metadata } from "next";
import Link from "next/link";
import { Bike, History } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import type { DashboardNavItem } from "@/components/layout/dashboard-nav";
import { Button } from "@/components/ui/button";
import { AdminUserMenu } from "@/features/admin/components/admin-user-menu";
import { getRiderRecord } from "@/features/rider/server";
import { requireUser } from "@/lib/dal";

export const metadata: Metadata = {
  title: { default: "Rider", template: "%s · ChopNow Rider" },
  robots: { index: false },
};
export const instant = false;

const nav: DashboardNavItem[] = [
  { label: "Deliveries", href: "/rider", icon: <Bike />, exact: true },
  { label: "History", href: "/rider/history", icon: <History /> },
];

export default async function RiderLayout({ children }: LayoutProps<"/rider">) {
  const u = await requireUser("/rider");
  const rider = await getRiderRecord(u.id);
  if (!rider || rider.status !== "approved") {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
        <Logo />
        <h1 className="mt-10 text-2xl font-semibold">
          {rider ? "Your rider application is being reviewed" : "You're not a ChopNow rider yet"}
        </h1>
        <p className="mt-2 max-w-md text-muted-foreground">
          {rider?.status === "suspended"
            ? "Your rider account is suspended. Contact ChopNow support."
            : rider
              ? "We'll let you know as soon as you're approved."
              : "Apply in a couple of minutes and start delivering across Lagos."}
        </p>
        {!rider && (
          <Button className="mt-6" asChild>
            <Link href="/ride">Apply to ride</Link>
          </Button>
        )}
      </main>
    );
  }
  return (
    <DashboardShell title="Rider" nav={nav} actions={<AdminUserMenu name={u.name} email={u.email} />}>
      {children}
    </DashboardShell>
  );
}
