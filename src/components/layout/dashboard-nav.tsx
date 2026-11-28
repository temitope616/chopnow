"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type DashboardNavItem = {
  label: string;
  href: string;
  /** Rendered icon element, e.g. <Store />. Elements serialise across the server/client boundary; components don't. */
  icon: React.ReactNode;
  /** Match only the exact path (for the area's overview page). */
  exact?: boolean;
};

const itemClass =
  "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground [&_svg]:size-4 [&_svg]:shrink-0";

export function DashboardNav({ items, onNavigate }: { items: DashboardNavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-0.5">
      {items.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(itemClass, active && "bg-sidebar-accent text-sidebar-foreground")}
          >
            {item.icon}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Suspense fallback: same layout, no active state. */
export function StaticDashboardNav({ items }: { items: DashboardNavItem[] }) {
  return (
    <nav className="flex flex-col gap-0.5">
      {items.map((item) => (
        <Link key={item.href} href={item.href} className={itemClass}>
          {item.icon}
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
