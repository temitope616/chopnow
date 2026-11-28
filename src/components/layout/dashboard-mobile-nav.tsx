"use client";

import { Suspense, useLayoutEffect, useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { DashboardNav, StaticDashboardNav, type DashboardNavItem } from "./dashboard-nav";

export function DashboardMobileNav({ title, items }: { title: string; items: DashboardNavItem[] }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  useLayoutEffect(() => close, []);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open dashboard menu">
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 gap-0 bg-sidebar p-0">
        <SheetHeader className="border-b border-sidebar-border p-4">
          <SheetTitle className="font-sans text-base">{title}</SheetTitle>
          <SheetDescription className="sr-only">Dashboard navigation</SheetDescription>
        </SheetHeader>
        <div className="p-3">
          <Suspense fallback={<StaticDashboardNav items={items} />}>
            <DashboardNav items={items} onNavigate={close} />
          </Suspense>
        </div>
      </SheetContent>
    </Sheet>
  );
}
