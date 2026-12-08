import Link from "next/link";
import {
  Beef,
  Coffee,
  Cookie,
  CupSoda,
  Leaf,
  Pizza,
  Soup,
  UtensilsCrossed,
  type LucideIcon,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const LOOK: Record<string, { icon: LucideIcon; tone: string; line: string }> = {
  "rice-and-pasta": {
    icon: UtensilsCrossed,
    tone: "bg-[#f6e3cf] text-[#a84513] dark:bg-[#2e2116] dark:text-[#f0a878]",
    line: "Jollof, fried rice, ofada",
  },
  "swallow-and-soups": {
    icon: Soup,
    tone: "bg-[#e7eedf] text-[#3d5a2a] dark:bg-[#1e2a1a] dark:text-[#a9cf93]",
    line: "Amala, egusi, ogbono",
  },
  "grills-and-bbq": {
    icon: Beef,
    tone: "bg-[#f3dccf] text-[#8a3a1c] dark:bg-[#2f1d16] dark:text-[#ef9f7d]",
    line: "Suya, grilled fish, turkey",
  },
  "fast-food": {
    icon: Pizza,
    tone: "bg-[#f8e7c9] text-[#8a5a10] dark:bg-[#2e2513] dark:text-[#e9c27a]",
    line: "Shawarma, burgers, pizza",
  },
  snacks: {
    icon: Cookie,
    tone: "bg-[#efe3d0] text-[#7a5a32] dark:bg-[#29221a] dark:text-[#d9b98f]",
    line: "Puff-puff, fries, chin chin",
  },
  breakfast: {
    icon: Coffee,
    tone: "bg-[#f1e6d6] text-[#6b4a2b] dark:bg-[#282119] dark:text-[#d7b48f]",
    line: "Akara, moi moi, yam & egg",
  },
  drinks: {
    icon: CupSoda,
    tone: "bg-[#f4dde0] text-[#8f2f45] dark:bg-[#2e1a1f] dark:text-[#ec9aae]",
    line: "Zobo, Chapman, fresh juice",
  },
  "local-delicacies": {
    icon: Leaf,
    tone: "bg-[#e2ece4] text-[#1f4d3a] dark:bg-[#17261d] dark:text-[#8fcfa9]",
    line: "Native rice, ofada & ayamase",
  },
};

/**
 * Image accordion (desktop): panels share one row and the hovered or focused
 * one expands to show its dishes. Keyboard users get the same via :focus-within.
 */
export function CategoryAccordion({ categories }: { categories: { id: string; name: string; slug: string }[] }) {
  return (
    <ul className="group/acc hidden h-72 gap-2 lg:flex" aria-label="Food categories">
      {categories.map((c, i) => {
        const look = LOOK[c.slug] ?? { icon: UtensilsCrossed, tone: "bg-sand text-primary", line: "" };
        const Icon = look.icon;
        return (
          <li
            key={c.id}
            className={cn(
              "relative min-w-0 flex-1 overflow-hidden rounded-2xl transition-[flex-grow] duration-500 ease-out focus-within:flex-[4] hover:flex-[4] motion-reduce:transition-none",
              i === 0 &&
                "flex-[4] group-focus-within/acc:flex-1 group-hover/acc:flex-1 group-focus-within/acc:focus-within:flex-[4] group-hover/acc:hover:flex-[4]",
              look.tone,
            )}
          >
            <Link
              href={`/explore?category=${c.slug}`}
              className="peer absolute inset-0 flex flex-col justify-end p-5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
            >
              <Icon className="absolute top-5 left-5 size-9 opacity-80" strokeWidth={1.5} aria-hidden="true" />
              <span className="font-display text-xl font-semibold whitespace-nowrap">{c.name}</span>
              <span className="mt-1 flex items-center gap-1 text-sm whitespace-nowrap opacity-80">
                {look.line} <ArrowRight className="size-4" aria-hidden="true" />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
