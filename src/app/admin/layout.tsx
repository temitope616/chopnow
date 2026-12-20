import type { Metadata } from "next";
import {
  BadgePercent,
  Bike,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  ScrollText,
  Settings,
  Store,
  Tags,
  Users,
  UtensilsCrossed,
  BarChart3,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import type { DashboardNavItem } from "@/components/layout/dashboard-nav";
import { AdminUserMenu } from "@/features/admin/components/admin-user-menu";
import { requireAdmin } from "@/lib/dal";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · ChopNow Admin" },
  robots: { index: false, follow: false },
};

// The admin area is rendered per request after a server-side admin check, so
// it opts out of the static-shell / instant-navigation validation.
export const instant = false;

const nav: DashboardNavItem[] = [
  { label: "Overview", href: "/admin", icon: <LayoutDashboard />, exact: true },
  { label: "Orders", href: "/admin/orders", icon: <ClipboardList /> },
  { label: "Restaurants", href: "/admin/restaurants", icon: <Store /> },
  { label: "Verifications", href: "/admin/verifications", icon: <ShieldCheck /> },
  { label: "Menu items", href: "/admin/menu", icon: <UtensilsCrossed /> },
  { label: "Categories", href: "/admin/categories", icon: <Tags /> },
  { label: "Customers", href: "/admin/customers", icon: <Users /> },
  { label: "Riders", href: "/admin/riders", icon: <Bike /> },
  { label: "Payments", href: "/admin/payments", icon: <CreditCard /> },
  { label: "Payouts", href: "/admin/payouts", icon: <Wallet /> },
  { label: "Reports", href: "/admin/reports", icon: <BarChart3 /> },
  { label: "Promotions", href: "/admin/promotions", icon: <BadgePercent /> },
  { label: "Support", href: "/admin/support", icon: <LifeBuoy /> },
  { label: "Settings", href: "/admin/settings", icon: <Settings /> },
  { label: "Audit log", href: "/admin/audit-log", icon: <ScrollText /> },
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  return (
    <DashboardShell title="Admin" nav={nav} actions={<AdminUserMenu name={admin.name} email={admin.email} />}>
      {children}
    </DashboardShell>
  );
}
