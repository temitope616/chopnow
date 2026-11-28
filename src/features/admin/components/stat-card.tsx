import Link from "next/link";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  href,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
  tone?: "default" | "attention";
}) {
  const body = (
    <>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold tabular-nums">{value}</p>
      {hint && (
        <p className={cn("mt-1 text-xs", tone === "attention" ? "text-pepper-strong" : "text-muted-foreground")}>
          {hint}
        </p>
      )}
    </>
  );
  const className = cn(
    "block rounded-xl border bg-card p-4",
    tone === "attention" && "border-pepper/40",
    href && "transition-colors hover:border-primary/40",
  );
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
