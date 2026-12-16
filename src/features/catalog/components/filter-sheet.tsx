"use client";

import { useEffect, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * On phones the filters slide up from the bottom; on large screens they sit
 * inline in the form. The controls stay inside the same <form>, so it still
 * submits as a plain GET request.
 */
export function FilterSheet({ active = 0, children }: { active?: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  return (
    <>
      <Button type="button" variant="outline" className="lg:hidden" onClick={() => setOpen(true)} aria-expanded={open}>
        <SlidersHorizontal data-icon="inline-start" />
        Filters and sort
        {active > 0 && (
          <span className="ml-1 rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{active}</span>
        )}
      </Button>
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={cn(
          "fixed inset-0 z-40 bg-black/40 transition-opacity lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <div
        role="group"
        aria-label="Filters"
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-2xl border-t bg-card p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl transition-[transform,visibility] duration-300 ease-out",
          "lg:contents",
          open ? "visible translate-y-0" : "invisible translate-y-full lg:visible",
        )}
      >
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <span className="mx-auto h-1.5 w-10 rounded-full bg-muted" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute top-3 right-3 rounded-full p-2 text-muted-foreground hover:bg-muted"
            aria-label="Close filters"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="flex flex-col gap-3 lg:contents">{children}</div>
      </div>
    </>
  );
}
