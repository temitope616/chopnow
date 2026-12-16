"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

const THRESHOLD = 70;

/** On touch screens, pulling down at the top of the page refreshes its live data. */
export function PullToRefresh() {
  const router = useRouter();
  const [pull, setPull] = useState(0);
  const [refreshing, start] = useTransition();
  const startY = useRef<number | null>(null);
  const pullRef = useRef(0);

  useEffect(() => {
    const onStart = (e: TouchEvent) => {
      startY.current = window.scrollY <= 0 ? e.touches[0].clientY : null;
    };
    const onMove = (e: TouchEvent) => {
      if (startY.current === null) return;
      const d = Math.max(0, e.touches[0].clientY - startY.current);
      pullRef.current = Math.min(d * 0.5, THRESHOLD * 1.4);
      setPull(pullRef.current);
    };
    const onEnd = () => {
      if (pullRef.current >= THRESHOLD) start(() => router.refresh());
      startY.current = null;
      pullRef.current = 0;
      setPull(0);
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
    };
  }, [router]);

  const visible = pull > 8 || refreshing;
  return (
    <div
      aria-live="polite"
      className={cn(
        "pointer-events-none fixed top-16 left-1/2 z-40 -translate-x-1/2 rounded-full border bg-card p-2 shadow-md transition-opacity",
        visible ? "opacity-100" : "opacity-0",
      )}
      style={{ marginTop: refreshing ? 12 : pull * 0.6 }}
    >
      <RefreshCw
        className={cn("size-5 text-primary", refreshing && "animate-spin")}
        style={refreshing ? undefined : { transform: `rotate(${pull * 4}deg)` }}
        aria-hidden="true"
      />
      <span className="sr-only">{refreshing ? "Refreshing" : ""}</span>
    </div>
  );
}
