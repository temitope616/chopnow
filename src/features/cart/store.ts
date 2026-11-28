"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * Guest cart, kept in localStorage. It holds only IDs and quantities: prices
 * are never stored client-side, because the server prices every cart
 * (`price_cart` in Phase 3). Phase 6 adds add/remove actions, the
 * one-restaurant rule and the merge into the server cart at login.
 */
export type GuestCartLine = {
  foodItemId: string;
  quantity: number;
  optionIds: string[];
  note?: string;
};

type CartState = {
  restaurantId: string | null;
  lines: GuestCartLine[];
};

export const useCartStore = create<CartState>()(
  persist((): CartState => ({ restaurantId: null, lines: [] }), {
    name: "chopnow-cart",
    storage: createJSONStorage(() => localStorage),
    version: 1,
  }),
);

export const selectItemCount = (s: CartState) => s.lines.reduce((sum, line) => sum + line.quantity, 0);
