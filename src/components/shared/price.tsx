import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";

type Props = {
  /** Amount in kobo. */
  kobo: number;
  /** Original price in kobo, shown struck through when higher than `kobo`. */
  compareAtKobo?: number;
  className?: string;
};

export function Price({ kobo, compareAtKobo, className }: Props) {
  const discounted = compareAtKobo !== undefined && compareAtKobo > kobo;
  return (
    <span className={cn("inline-flex items-baseline gap-1.5 font-semibold tabular-nums", className)}>
      <span>{formatNaira(kobo)}</span>
      {discounted && (
        <s className="text-[0.85em] font-normal text-muted-foreground">
          <span className="sr-only">was </span>
          {formatNaira(compareAtKobo)}
        </s>
      )}
    </span>
  );
}
