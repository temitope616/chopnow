"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/hooks/use-hydrated";
import { selectItemCount, useCartStore } from "../store";

export function CartButton() {
  const hydrated = useHydrated();
  const count = useCartStore(selectItemCount);
  const shown = hydrated ? count : 0;

  return (
    <Button variant="ghost" size="icon" asChild className="relative">
      <Link href="/cart" aria-label={shown ? `Cart, ${shown} item${shown === 1 ? "" : "s"}` : "Cart, empty"}>
        <ShoppingBag className="size-5" />
        {shown > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-pepper px-1 text-[0.6875rem] font-semibold text-pepper-foreground tabular-nums">
            {shown > 99 ? "99+" : shown}
          </span>
        )}
      </Link>
    </Button>
  );
}
