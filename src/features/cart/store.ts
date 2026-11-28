"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { MAX_QUANTITY } from "./pricing";

/**
 * Guest cart, kept in localStorage. It holds only IDs, quantities and notes:
 * prices are never stored or trusted client-side. The cart page asks the
 * server to price it. Checkout (Phase 7) moves it to the server cart.
 */
export type GuestCartLine = {
  key: string;
  foodItemId: string;
  quantity: number;
  optionIds: string[];
  note?: string;
};

type AddResult = { ok: true } | { ok: false; reason: "other_restaurant" };

type CartState = {
  restaurantId: string | null;
  lines: GuestCartLine[];
  add: (restaurantId: string, line: Omit<GuestCartLine, "key">) => AddResult;
  replaceWith: (restaurantId: string, line: Omit<GuestCartLine, "key">) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

/** Same meal + same options + same note = one line with a bigger quantity. */
const lineKey = (l: Omit<GuestCartLine, "key">) =>
  [l.foodItemId, [...l.optionIds].sort().join(","), l.note?.trim() ?? ""].join("|");
const clamp = (n: number) => Math.min(MAX_QUANTITY, Math.max(1, Math.round(n)));

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      restaurantId: null,
      lines: [],
      add: (restaurantId, line) => {
        const state = get();
        if (state.restaurantId && state.restaurantId !== restaurantId && state.lines.length > 0) {
          return { ok: false, reason: "other_restaurant" };
        }
        const key = lineKey(line);
        const existing = state.lines.find((l) => l.key === key);
        set({
          restaurantId,
          lines: existing
            ? state.lines.map((l) => (l.key === key ? { ...l, quantity: clamp(l.quantity + line.quantity) } : l))
            : [...state.lines, { ...line, quantity: clamp(line.quantity), key }],
        });
        return { ok: true };
      },
      replaceWith: (restaurantId, line) =>
        set({ restaurantId, lines: [{ ...line, quantity: clamp(line.quantity), key: lineKey(line) }] }),
      setQuantity: (key, quantity) =>
        set({ lines: get().lines.map((l) => (l.key === key ? { ...l, quantity: clamp(quantity) } : l)) }),
      remove: (key) => {
        const lines = get().lines.filter((l) => l.key !== key);
        set({ lines, restaurantId: lines.length ? get().restaurantId : null });
      },
      clear: () => set({ lines: [], restaurantId: null }),
    }),
    {
      name: "chopnow-cart",
      storage: createJSONStorage(() => localStorage),
      version: 2,
      migrate: () => ({ restaurantId: null, lines: [] }), // v1 lines had no keys
      partialize: (s) => ({ restaurantId: s.restaurantId, lines: s.lines }),
    },
  ),
);

export const selectItemCount = (s: CartState) => s.lines.reduce((sum, line) => sum + line.quantity, 0);
