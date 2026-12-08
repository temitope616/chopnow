import Link from "next/link";
import { Suspense } from "react";
import { LogoMark } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { DashboardMobileNav } from "./dashboard-mobile-nav";
import { DashboardNav, StaticDashboardNav, type DashboardNavItem } from "./dashboard-nav";

type Props = {
  /** Area name shown under the logo, e.g. "Restaurant", "Admin", "Rider". */
  title: string;
  nav: DashboardNavItem[];
  /** Right side of the top bar (user menu, open/closed toggle…). */
  actions?: React.ReactNode;
  children: React.ReactNode;
};

/**
 * Shared shell for the restaurant, rider and admin areas: fixed sidebar on
 * desktop, sheet menu on mobile. Each area's layout wraps this after its
 * server-side role check (Phase 5+).
 */
export function DashboardShell({ title, nav, actions, children }: Props) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <Link href="/" className="flex h-16 items-center gap-2 border-b border-sidebar-border px-4">
          <LogoMark className="size-7" />
          <span className="flex flex-col leading-tight">
            <span className="font-display text-base font-semibold">ChopNow</span>
            <span className="text-xs text-muted-foreground">{title}</span>
          </span>
        </Link>
        <div className="flex-1 overflow-y-auto p-3">
          <Suspense fallback={<StaticDashboardNav items={nav} />}>
            <DashboardNav items={nav} />
          </Suspense>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur sm:px-6">
          <DashboardMobileNav title={`ChopNow ${title}`} items={nav} />
          <span className="font-display text-base font-semibold lg:hidden">{title}</span>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            {actions}
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

/** Standard page heading inside a dashboard. */
export function DashboardPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}
