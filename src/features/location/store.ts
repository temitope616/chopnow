"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type DeliveryLocation = { city: string; area: string };

type LocationState = {
  location: DeliveryLocation | null;
  setLocation: (location: DeliveryLocation) => void;
};

/** Cookie the server reads to estimate delivery fees. Not sensitive: just an area name. */
export const AREA_COOKIE = "chopnow_area";

/** The delivery area a visitor is browsing for. */
export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      location: null,
      setLocation: (location) => {
        document.cookie = `${AREA_COOKIE}=${encodeURIComponent(location.area)}; path=/; max-age=31536000; samesite=lax`;
        set({ location });
      },
    }),
    { name: "chopnow-location", storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);
