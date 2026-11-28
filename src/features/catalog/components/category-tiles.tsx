import Link from "next/link";
import { Beef, Coffee, Cookie, CupSoda, Leaf, Pizza, Soup, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  "rice-and-pasta": UtensilsCrossed,
  "swallow-and-soups": Soup,
  "grills-and-bbq": Beef,
  "fast-food": Pizza,
  snacks: Cookie,
  breakfast: Coffee,
  drinks: CupSoda,
  "local-delicacies": Leaf,
};

type Category = { id: string; name: string; slug: string };

/** Horizontal scroller on phones, grid on larger screens. */
export function CategoryTiles({ categories, active }: { categories: Category[]; active?: string }) {
  return (
    <ul className="-mx-4 flex snap-x scrollbar-none gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-8">
      {categories.map((c) => {
        const Icon = ICONS[c.slug] ?? UtensilsCrossed;
        const isActive = active === c.slug;
        return (
          <li key={c.id} className="flex shrink-0 snap-start">
            <Link
              href={isActive ? "/explore" : `/explore?category=${c.slug}`}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex h-full w-28 flex-col items-center gap-2 rounded-xl border bg-card px-2 py-4 text-center transition-colors hover:border-primary/40 sm:w-auto",
                isActive && "border-primary bg-forest-soft",
              )}
            >
              <span className="flex size-11 items-center justify-center rounded-full bg-sand text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="text-xs leading-tight font-medium sm:text-sm">{c.name}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
