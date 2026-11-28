"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/config/site";
import { cn } from "@/lib/utils";

export function isActivePath(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

type Props = {
  items: NavItem[];
  className?: string;
  linkClassName?: string;
  onNavigate?: () => void;
};

const base =
  "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * Nav with active-link styling. `usePathname` suspends on routes with unknown
 * dynamic params under Cache Components, so render this inside <Suspense>
 * with <StaticNavLinks> as the fallback.
 */
export function NavLinks({ items, className, linkClassName, onNavigate }: Props) {
  const pathname = usePathname();
  return (
    <nav className={className}>
      {items.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(base, active && "text-foreground", linkClassName)}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function StaticNavLinks({ items, className, linkClassName }: Omit<Props, "onNavigate">) {
  return (
    <nav className={className}>
      {items.map((item) => (
        <Link key={item.href} href={item.href} className={cn(base, linkClassName)}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
