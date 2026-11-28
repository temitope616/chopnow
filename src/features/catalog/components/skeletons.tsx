import { Skeleton } from "@/components/ui/skeleton";

export function CardGridSkeleton({
  count = 6,
  aspect = "aspect-[16/9]",
  cols = "sm:grid-cols-2 lg:grid-cols-3",
}: {
  count?: number;
  aspect?: string;
  cols?: string;
}) {
  return (
    <div className={`grid gap-4 ${cols}`} aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border bg-card">
          <Skeleton className={`${aspect} w-full rounded-none`} />
          <div className="space-y-2 p-4">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TileRowSkeleton() {
  return (
    <div
      className="flex gap-3 overflow-hidden sm:grid sm:grid-cols-4 lg:grid-cols-8"
      aria-busy="true"
      aria-label="Loading"
    >
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className="h-28 w-28 shrink-0 rounded-xl sm:w-auto" />
      ))}
    </div>
  );
}
