import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = { average: number | null; count: number; className?: string };

/**
 * Shows "New" until a restaurant or meal has real reviews. Ratings are never
 * seeded or invented.
 */
export function Rating({ average, count, className }: Props) {
  if (!count || average === null) {
    return (
      <span className={cn("inline-flex items-center gap-1 text-xs font-medium text-muted-foreground", className)}>
        <Star className="size-3.5" aria-hidden="true" />
        New
      </span>
    );
  }
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium", className)}>
      <Star className="size-3.5 fill-pepper text-pepper" aria-hidden="true" />
      <span className="tabular-nums">{average.toFixed(1)}</span>
      <span className="text-muted-foreground">({count})</span>
      <span className="sr-only">
        out of 5 from {count} review{count === 1 ? "" : "s"}
      </span>
    </span>
  );
}
