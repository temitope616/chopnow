"use client";

import { useSearchParams } from "next/navigation";
import { Confetti } from "@/components/fx/confetti";

/** Confetti once, right after checkout redirects here with ?placed=1. */
export function PlacedCelebration() {
  return useSearchParams().get("placed") === "1" ? <Confetti /> : null;
}
