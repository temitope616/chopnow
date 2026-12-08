"use client";

import Link from "next/link";
import { Suspense, useLayoutEffect, useState } from "react";
import { Menu } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { LocationSelector } from "@/features/location/components/location-selector";
import { mainNav } from "@/config/site";
import { NavLinks, StaticNavLinks } from "./nav-links";

/** `account` is server-rendered (login buttons or the signed-in user's links). */
export function MobileNav({ account }: { account: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  // Routes stay mounted (hidden) after navigation under Cache Components.
  // Close the sheet when this instance is hidden so it isn't open on return.
  useLayoutEffect(() => close, []);

  const linkClassName = "block px-2 py-3 text-base";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[85%] max-w-sm gap-0 p-0">
        <SheetHeader className="border-b p-4">
          <SheetTitle asChild>
            <div>
              <Logo />
            </div>
          </SheetTitle>
          <SheetDescription className="sr-only">Main navigation</SheetDescription>
        </SheetHeader>
        {/* Close the sheet when any link inside it is followed. */}
        <div
          className="flex flex-1 flex-col gap-2 overflow-y-auto p-4"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) close();
          }}
        >
          <LocationSelector className="mb-2 w-full max-w-none" />
          <Suspense fallback={<StaticNavLinks items={mainNav} linkClassName={linkClassName} />}>
            <NavLinks items={mainNav} onNavigate={close} linkClassName={linkClassName} />
          </Suspense>
          <Separator className="my-3" />
          {account}
          <Link
            href="/partner"
            onClick={close}
            className="mt-4 px-2 text-sm text-muted-foreground hover:text-foreground"
          >
            Own a restaurant? Partner with us
          </Link>
          <div className="mt-auto flex items-center justify-between border-t px-2 pt-4">
            <span className="text-sm text-muted-foreground">Appearance</span>
            <ThemeToggle />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
