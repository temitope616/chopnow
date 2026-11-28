import { FlaskConical } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/** Required on every seeded restaurant (`is_demo = true`). */
export function DemoBadge({ className }: { className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          className={cn(
            "inline-flex h-6 items-center gap-1 rounded-full border border-dashed border-muted-foreground/40 bg-card px-2 text-xs font-medium text-muted-foreground",
            className,
          )}
        >
          <FlaskConical className="size-3" aria-hidden="true" />
          Demo restaurant
        </span>
      </TooltipTrigger>
      <TooltipContent>Sample listing for demonstration. Not a real business yet.</TooltipContent>
    </Tooltip>
  );
}
