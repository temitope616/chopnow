"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type DeliveryLocation = { city: string; area: string };

type LocationState = {
  location: DeliveryLocation | null;
  setLocation: (location: DeliveryLocation) => void;
};

/** The delivery area a visitor is browsing for. Used to estimate delivery fees. */
export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      location: null,
      setLocation: (location) => set({ location }),
    }),
    { name: "chopnow-location", storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);
