"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { ClipboardList, Compass, Heart, Home, UserRound, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS: { href: string; label: string; icon: LucideIcon; match: (p: string) => boolean }[] = [
  { href: "/", label: "Home", icon: Home, match: (p) => p === "/" },
  {
    href: "/explore",
    label: "Explore",
    icon: Compass,
    match: (p) => p.startsWith("/explore") || p.startsWith("/restaurants"),
  },
  {
    href: "/account/orders",
    label: "Orders",
    icon: ClipboardList,
    match: (p) => p.startsWith("/account/orders") || p.startsWith("/orders"),
  },
  { href: "/account/favourites", label: "Saved", icon: Heart, match: (p) => p.startsWith("/account/favourites") },
  {
    href: "/account/profile",
    label: "Profile",
    icon: UserRound,
    match: (p) =>
      p.startsWith("/account/profile") || p.startsWith("/account/addresses") || p.startsWith("/account/notifications"),
  },
];

function Bar({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-2xl border bg-card/90 p-1.5 shadow-[0_18px_40px_-12px_rgb(0_0_0/0.35)] backdrop-blur-xl md:hidden"
    >
      <ul className="grid grid-cols-5">
        {ITEMS.map((item) => {
          const active = pathname ? item.match(pathname) : false;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[0.6875rem] font-medium transition-colors active:scale-95",
                  active ? "text-primary-foreground" : "text-muted-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="bottom-nav-pill"
                    className="absolute inset-0 rounded-xl bg-primary"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <item.icon className="relative size-5" aria-hidden="true" />
                <span className="relative">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Floating bottom navigation for phones. Render inside <Suspense fallback={<BottomNavStatic />}>. */
export function BottomNav() {
  return <Bar pathname={usePathname()} />;
}

export function BottomNavStatic() {
  return <Bar pathname={null} />;
}
