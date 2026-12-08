import Image from "next/image";
import { Beef, Coffee, Cookie, CupSoda, Leaf, Pizza, Soup, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A meal or restaurant photo. Until a real photo is uploaded in the admin
 * dashboard, shows a calm branded tile with a category icon. Never a stock
 * photo of a different dish.
 */
const CATEGORY_LOOK: Record<string, { icon: LucideIcon; tone: string }> = {
  "rice-and-pasta": {
    icon: UtensilsCrossed,
    tone: "bg-[#f6e3cf] text-[#a84513] dark:bg-[#2e2116] dark:text-[#f0a878]",
  },
  "swallow-and-soups": { icon: Soup, tone: "bg-[#e7eedf] text-[#3d5a2a] dark:bg-[#1e2a1a] dark:text-[#a9cf93]" },
  "grills-and-bbq": { icon: Beef, tone: "bg-[#f3dccf] text-[#8a3a1c] dark:bg-[#2f1d16] dark:text-[#ef9f7d]" },
  "fast-food": { icon: Pizza, tone: "bg-[#f8e7c9] text-[#8a5a10] dark:bg-[#2e2513] dark:text-[#e9c27a]" },
  snacks: { icon: Cookie, tone: "bg-[#efe3d0] text-[#7a5a32] dark:bg-[#29221a] dark:text-[#d9b98f]" },
  breakfast: { icon: Coffee, tone: "bg-[#f1e6d6] text-[#6b4a2b] dark:bg-[#282119] dark:text-[#d7b48f]" },
  drinks: { icon: CupSoda, tone: "bg-[#f4dde0] text-[#8f2f45] dark:bg-[#2e1a1f] dark:text-[#ec9aae]" },
  "local-delicacies": { icon: Leaf, tone: "bg-[#e2ece4] text-[#1f4d3a] dark:bg-[#17261d] dark:text-[#8fcfa9]" },
};
const DEFAULT_LOOK = { icon: UtensilsCrossed, tone: "bg-sand text-primary" };

type Props = {
  src: string | null;
  alt: string;
  category?: string | null;
  className?: string;
  sizes: string;
  priority?: boolean;
  /** Illustrative photo to use when the restaurant hasn't uploaded one (see config/food-photos). */
  fallbackSrc?: string | null;
  /** Adds a subtle zoom on hover/press when inside a `group` card. */
  zoom?: boolean;
};

export function FoodImage({ src, alt, category, className, sizes, priority, fallbackSrc, zoom }: Props) {
  const photo = src ?? fallbackSrc ?? null;
  if (photo) {
    return (
      <div className={cn("relative overflow-hidden bg-muted", className)}>
        <Image
          src={photo}
          alt={src ? alt : `${alt} (illustrative photo)`}
          fill
          sizes={sizes}
          priority={priority}
          className={cn(
            "object-cover",
            zoom &&
              "transition-transform duration-700 ease-out group-hover:scale-[1.06] group-active:scale-[1.03] motion-reduce:transition-none",
          )}
        />
      </div>
    );
  }
  const { icon: Icon, tone } = (category && CATEGORY_LOOK[category]) || DEFAULT_LOOK;
  return (
    <div
      className={cn("relative flex items-center justify-center overflow-hidden", tone, className)}
      role="img"
      aria-label={`${alt} (photo coming soon)`}
    >
      <Icon className="size-10 opacity-70" strokeWidth={1.5} aria-hidden="true" />
    </div>
  );
}
