import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgePercent,
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Store,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import type { DashboardNavItem } from "@/components/layout/dashboard-nav";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { AdminUserMenu } from "@/features/admin/components/admin-user-menu";
import { OpenToggle, RestaurantSwitcher } from "@/features/vendor/components/vendor-controls";
import { getVendorContext } from "@/features/vendor/server/access";
import { canPostFood } from "@/features/vendor/server/kyc";

export const metadata: Metadata = {
  title: { default: "Restaurant dashboard", template: "%s · ChopNow for restaurants" },
  robots: { index: false, follow: false },
};

// Rendered per request after the membership check.
export const instant = false;

const nav: DashboardNavItem[] = [
  { label: "Overview", href: "/vendor", icon: <LayoutDashboard />, exact: true },
  { label: "Orders", href: "/vendor/orders", icon: <ClipboardList /> },
  { label: "Menu", href: "/vendor/menu", icon: <UtensilsCrossed /> },
  { label: "Promotions", href: "/vendor/promotions", icon: <BadgePercent /> },
  { label: "Analytics", href: "/vendor/analytics", icon: <BarChart3 /> },
  { label: "Earnings", href: "/vendor/earnings", icon: <Wallet /> },
  { label: "Profile", href: "/vendor/profile", icon: <Store /> },
  { label: "Settings", href: "/vendor/settings", icon: <Settings /> },
  { label: "Verification", href: "/vendor/verification", icon: <ShieldCheck /> },
];

export default async function VendorLayout({ children }: LayoutProps<"/vendor">) {
  const ctx = await getVendorContext();

  if (!ctx) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
        <Logo />
        <h1 className="mt-10 text-2xl font-semibold">You don&apos;t manage a restaurant yet</h1>
        <p className="mt-2 max-w-md text-muted-foreground">
          The restaurant dashboard is for ChopNow partner restaurants. If you own a restaurant, get in touch and
          we&apos;ll set up your account.
        </p>
        <div className="mt-6 flex gap-3">
          <Button asChild>
            <Link href="/partner">Partner with ChopNow</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/">Back to ChopNow</Link>
          </Button>
        </div>
      </main>
    );
  }

  return (
    <DashboardShell
      title={ctx.restaurant.name}
      nav={nav}
      actions={
        <>
          <RestaurantSwitcher current={ctx.restaurant.id} options={ctx.memberships} />
          <OpenToggle
            key={String(ctx.restaurant.isOpen)}
            open={ctx.restaurant.isOpen}
            disabled={ctx.restaurant.status !== "approved"}
          />
          <AdminUserMenu name={ctx.user.name} email={ctx.user.email} />
        </>
      }
    >
      {!canPostFood(ctx.restaurant) && (
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-warning/40 bg-warning-soft p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>
            {ctx.restaurant.kycStatus === "pending"
              ? "Your verification is being reviewed. You can add meals as soon as ChopNow approves it."
              : "Verify your identity (live selfie, WhatsApp number and ID) to start posting meals."}
          </p>
          {ctx.restaurant.kycStatus !== "pending" && (
            <Button asChild size="sm">
              <Link href="/vendor/verification">Verify now</Link>
            </Button>
          )}
        </div>
      )}
      {children}
    </DashboardShell>
  );
}
