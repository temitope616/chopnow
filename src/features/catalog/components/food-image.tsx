import Image from "next/image";
import { Beef, Coffee, Cookie, CupSoda, Leaf, Pizza, Soup, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A meal or restaurant photo. Until a real photo is uploaded in the admin
 * dashboard, shows a calm branded tile with a category icon. Never a stock
 * photo of a different dish.
 */
const CATEGORY_LOOK: Record<string, { icon: LucideIcon; tone: string }> = {
  "rice-and-pasta": { icon: UtensilsCrossed, tone: "bg-[#f6e3cf] text-[#a84513]" },
  "swallow-and-soups": { icon: Soup, tone: "bg-[#e7eedf] text-[#3d5a2a]" },
  "grills-and-bbq": { icon: Beef, tone: "bg-[#f3dccf] text-[#8a3a1c]" },
  "fast-food": { icon: Pizza, tone: "bg-[#f8e7c9] text-[#8a5a10]" },
  snacks: { icon: Cookie, tone: "bg-[#efe3d0] text-[#7a5a32]" },
  breakfast: { icon: Coffee, tone: "bg-[#f1e6d6] text-[#6b4a2b]" },
  drinks: { icon: CupSoda, tone: "bg-[#f4dde0] text-[#8f2f45]" },
  "local-delicacies": { icon: Leaf, tone: "bg-[#e2ece4] text-[#1f4d3a]" },
};
const DEFAULT_LOOK = { icon: UtensilsCrossed, tone: "bg-sand text-primary" };

type Props = {
  src: string | null;
  alt: string;
  category?: string | null;
  className?: string;
  sizes: string;
  priority?: boolean;
};

export function FoodImage({ src, alt, category, className, sizes, priority }: Props) {
  if (src) {
    return (
      <div className={cn("relative overflow-hidden bg-muted", className)}>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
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
