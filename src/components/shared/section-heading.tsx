import { cn } from "@/lib/utils";

type Props = {
  title: string;
  description?: string;
  /** Right-aligned slot, usually a "See all" link. */
  action?: React.ReactNode;
  as?: "h1" | "h2" | "h3";
  className?: string;
};

export function SectionHeading({ title, description, action, as: Heading = "h2", className }: Props) {
  return (
    <div className={cn("flex items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        <Heading className="text-2xl font-semibold sm:text-[1.75rem]">{title}</Heading>
        {description && <p className="mt-1 text-sm text-muted-foreground sm:text-base">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
