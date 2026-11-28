import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Plain GET form: filters live in the URL, so they work without JS, survive
 * refreshes and can be shared.
 */
export function ListFilters({
  q,
  placeholder = "Search",
  searchable = true,
  filters,
  children,
}: {
  q?: string;
  placeholder?: string;
  searchable?: boolean;
  filters?: { name: string; value?: string; options: { value: string; label: string }[]; allLabel: string }[];
  children?: React.ReactNode;
}) {
  return (
    <form method="get" className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
      {searchable && (
        <div className="relative flex-1">
          <Search
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input name="q" defaultValue={q} placeholder={placeholder} className="pl-9" aria-label={placeholder} />
        </div>
      )}
      {filters?.map((f) => (
        <select
          key={f.name}
          name={f.name}
          defaultValue={f.value ?? ""}
          aria-label={f.allLabel}
          className="h-11 rounded-md border border-input bg-card px-3 text-sm"
        >
          <option value="">{f.allLabel}</option>
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ))}
      {children}
      <Button type="submit" variant="secondary">
        Apply
      </Button>
    </form>
  );
}

export const PAGE_SIZE = 20;

export function pageFromParams(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

export function Pagination({
  page,
  hasNext,
  params,
  basePath,
}: {
  page: number;
  hasNext: boolean;
  params: Record<string, string | undefined>;
  basePath: string;
}) {
  if (page === 1 && !hasNext) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    sp.set("page", String(p));
    return `${basePath}?${sp.toString()}`;
  };
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between">
      <span className="text-sm text-muted-foreground">Page {page}</span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" asChild={page > 1} disabled={page <= 1}>
          {page > 1 ? (
            <Link href={href(page - 1)}>
              <ChevronLeft /> Previous
            </Link>
          ) : (
            <span>
              <ChevronLeft /> Previous
            </span>
          )}
        </Button>
        <Button variant="outline" size="sm" asChild={hasNext} disabled={!hasNext}>
          {hasNext ? (
            <Link href={href(page + 1)}>
              Next <ChevronRight />
            </Link>
          ) : (
            <span>
              Next <ChevronRight />
            </span>
          )}
        </Button>
      </div>
    </nav>
  );
}

/** Bordered, horizontally scrollable wrapper so wide tables never break the page on phones. */
export function TableCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("overflow-x-auto rounded-xl border bg-card", className)}>{children}</div>;
}

export function str(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v?.trim() || undefined;
}

export function formatDate(d: Date | string | null | undefined, withTime = false): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone: "Africa/Lagos",
  }).format(new Date(d));
}
