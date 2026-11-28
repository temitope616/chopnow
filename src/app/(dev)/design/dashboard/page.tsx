import type { Metadata } from "next";
import { BarChart3, ClipboardList, LayoutDashboard, Settings, Store, UtensilsCrossed, Wallet } from "lucide-react";
import { DashboardPageHeader, DashboardShell } from "@/components/layout/dashboard-shell";
import type { DashboardNavItem } from "@/components/layout/dashboard-nav";
import { EmptyState } from "@/components/shared/empty-state";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export const instant = true;

export const metadata: Metadata = {
  title: "Dashboard shell",
  robots: { index: false, follow: false },
};

// Preview only: links point at /design/dashboard so the active state is visible.
const nav: DashboardNavItem[] = [
  { label: "Overview", href: "/design/dashboard", icon: <LayoutDashboard />, exact: true },
  { label: "Orders", href: "/design/dashboard/orders", icon: <ClipboardList /> },
  { label: "Menu", href: "/design/dashboard/menu", icon: <UtensilsCrossed /> },
  { label: "Analytics", href: "/design/dashboard/analytics", icon: <BarChart3 /> },
  { label: "Earnings", href: "/design/dashboard/earnings", icon: <Wallet /> },
  { label: "Profile", href: "/design/dashboard/profile", icon: <Store /> },
  { label: "Settings", href: "/design/dashboard/settings", icon: <Settings /> },
];

export default function DashboardPreviewPage() {
  return (
    <DashboardShell
      title="Restaurant"
      nav={nav}
      actions={
        <div className="flex items-center gap-2">
          <Switch id="open" />
          <Label htmlFor="open" className="text-sm">
            Accepting orders
          </Label>
        </div>
      }
    >
      <DashboardPageHeader
        title="Today"
        description="Preview of the shell used by the restaurant, rider and admin areas. Sidebar links are placeholders."
      />
      <EmptyState
        icon={ClipboardList}
        title="No orders yet today"
        description="New orders appear here instantly. Keep this page open during opening hours."
      />
    </DashboardShell>
  );
}
