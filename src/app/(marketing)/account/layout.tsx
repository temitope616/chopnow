import Link from "next/link";
import { Container } from "@/components/layout/container";

const tabs = [
  { href: "/account/orders", label: "My orders" },
  { href: "/account/points", label: "ChopPoints" },
  { href: "/account/favourites", label: "Favourites" },
  { href: "/account/addresses", label: "Addresses" },
  { href: "/account/notifications", label: "Notifications" },
  { href: "/account/profile", label: "Profile" },
  { href: "/account/support", label: "Support" },
];

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-3xl font-semibold">My account</h1>
      <nav
        aria-label="Account"
        className="-mx-4 mt-4 mb-6 flex scrollbar-none gap-2 overflow-x-auto border-b px-4 pb-3 sm:mx-0 sm:px-0"
      >
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className="shrink-0 rounded-full border bg-card px-4 py-1.5 text-sm font-medium hover:bg-muted"
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {children}
    </Container>
  );
}
