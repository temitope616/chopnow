"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { setAcceptingOrders, switchRestaurant } from "@/app/vendor/actions";

/** "Accepting orders" switch in the dashboard header. */
export function OpenToggle({ open, disabled }: { open: boolean; disabled?: boolean }) {
  const router = useRouter();
  const [checked, setChecked] = useState(open);
  const [pending, start] = useTransition();

  return (
    <div className="flex items-center gap-2">
      <Switch
        id="accepting-orders"
        checked={checked}
        disabled={pending || disabled}
        onCheckedChange={(value) => {
          setChecked(value);
          const fd = new FormData();
          if (value) fd.set("open", "on");
          start(async () => {
            const res = await setAcceptingOrders(null, fd);
            if (res.ok) toast.success(res.message ?? "Saved");
            else {
              setChecked(!value);
              toast.error(res.error);
            }
            router.refresh();
          });
        }}
      />
      <Label htmlFor="accepting-orders" className="text-sm whitespace-nowrap">
        {checked ? "Open" : "Closed"}
        <span className="sr-only"> for orders</span>
      </Label>
    </div>
  );
}

/** Shown only to people on more than one restaurant's team. */
export function RestaurantSwitcher({ current, options }: { current: string; options: { id: string; name: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  if (options.length < 2) return null;
  return (
    <select
      aria-label="Restaurant"
      value={current}
      disabled={pending}
      onChange={(e) =>
        start(async () => {
          await switchRestaurant(e.target.value);
          router.refresh();
        })
      }
      className="h-9 max-w-40 rounded-md border border-input bg-card px-2 text-sm"
    >
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </select>
  );
}

/**
 * Re-fetches the page's server data every `seconds` while the tab is visible,
 * so new orders appear without a reload. (Supabase Realtime was replaced by
 * polling when the project moved to Neon.)
 */
export function AutoRefresh({ seconds = 15 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const id = window.setInterval(tick, seconds * 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [router, seconds]);
  return null;
}
