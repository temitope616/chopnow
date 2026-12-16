"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { History, X } from "lucide-react";
import { FoodImage } from "./food-image";

const KEY = "chopnow-recently-viewed";
type Viewed = { slug: string; name: string; area: string; image: string | null };

function read(): Viewed[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => x && typeof x.slug === "string").slice(0, 8) : [];
  } catch {
    return [];
  }
}

/** Remembers a restaurant page visit on this device (nothing is sent anywhere). */
export function TrackRecentlyViewed(props: Viewed) {
  const { slug, name, area, image } = props;
  useEffect(() => {
    const next = [{ slug, name, area, image }, ...read().filter((v) => v.slug !== slug)].slice(0, 8);
    localStorage.setItem(KEY, JSON.stringify(next));
  }, [slug, name, area, image]);
  return null;
}

/** "Recently viewed" row on the homepage. Shows nothing for first-time visitors. */
export function RecentlyViewed() {
  const [items, setItems] = useState<Viewed[]>([]);
  useEffect(() => {
    // Read after mount: localStorage only exists in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing from an external store once
    setItems(read());
  }, []);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="recently-viewed">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="recently-viewed" className="flex items-center gap-2 text-2xl font-semibold">
          <History className="size-5 text-pepper" aria-hidden="true" /> Recently viewed
        </h2>
        <button
          type="button"
          onClick={() => {
            localStorage.removeItem(KEY);
            setItems([]);
          }}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <X className="size-3.5" aria-hidden="true" /> Clear
        </button>
      </div>
      <div className="-mx-4 flex snap-x scrollbar-none gap-3 overflow-x-auto px-4 pb-1">
        {items.map((v) => (
          <Link
            key={v.slug}
            href={`/restaurants/${v.slug}`}
            className="group w-44 shrink-0 snap-start overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md"
          >
            <FoodImage src={v.image} alt={v.name} sizes="176px" zoom className="aspect-[4/3] w-full" />
            <span className="block truncate px-3 pt-2 text-sm font-medium">{v.name}</span>
            <span className="block truncate px-3 pb-2.5 text-xs text-muted-foreground">{v.area}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
