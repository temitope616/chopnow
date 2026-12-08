import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import {
  AuthButtons,
  HeaderAccount,
  MobileAccount,
  MobileAuthButtons,
} from "@/features/auth/components/header-account";
import { CartButton } from "@/features/cart/components/cart-button";
import { LocationSelector } from "@/features/location/components/location-selector";
import { mainNav } from "@/config/site";
import { Container } from "./container";
import { MobileNav } from "./mobile-nav";
import { NavLinks, StaticNavLinks } from "./nav-links";

/**
 * Public header. The account area reads the session, so it streams in behind
 * <Suspense> while the rest of the header is part of the static shell.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <Container className="flex h-16 items-center gap-2">
        <MobileNav
          account={
            <Suspense fallback={<MobileAuthButtons />}>
              <MobileAccount />
            </Suspense>
          }
        />
        <Logo className="mr-2" />
        <LocationSelector className="hidden lg:inline-flex" />

        <Suspense fallback={<StaticNavLinks items={mainNav} className="ml-auto hidden items-center md:flex" />}>
          <NavLinks items={mainNav} className="ml-auto hidden items-center md:flex" />
        </Suspense>

        <div className="ml-auto flex items-center gap-1 md:ml-2">
          <ThemeToggle className="hidden sm:inline-flex" />
          <CartButton />
          <Suspense fallback={<AuthButtons />}>
            <HeaderAccount />
          </Suspense>
        </div>
      </Container>
    </header>
  );
}
