import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { CartButton } from "@/features/cart/components/cart-button";
import { LocationSelector } from "@/features/location/components/location-selector";
import { mainNav } from "@/config/site";
import { Container } from "./container";
import { MobileNav } from "./mobile-nav";
import { NavLinks, StaticNavLinks } from "./nav-links";

/**
 * Public header. The auth buttons become a user menu in Phase 5; that part
 * reads the session, so it will render inside its own <Suspense> boundary.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <Container className="flex h-16 items-center gap-2">
        <MobileNav />
        <Logo className="mr-2" />
        <LocationSelector className="hidden lg:inline-flex" />

        <Suspense fallback={<StaticNavLinks items={mainNav} className="ml-auto hidden items-center md:flex" />}>
          <NavLinks items={mainNav} className="ml-auto hidden items-center md:flex" />
        </Suspense>

        <div className="ml-auto flex items-center gap-1 md:ml-2">
          <CartButton />
          <Button variant="ghost" asChild className="hidden sm:inline-flex">
            <Link href="/login">Log in</Link>
          </Button>
          <Button asChild className="hidden sm:inline-flex">
            <Link href="/signup">Sign up</Link>
          </Button>
        </div>
      </Container>
    </header>
  );
}
