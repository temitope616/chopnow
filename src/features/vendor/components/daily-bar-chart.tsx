import { formatNaira } from "@/lib/money";

type Point = { day: string; orders: number; earnings: number };

const dayLabel = (iso: string) =>
  new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

/**
 * Daily earnings, one series. Thin columns (max 24px) with 4px rounded tops on
 * a single baseline, a hairline grid whose top line is the best day, a tooltip
 * on hover/focus for every bar, and the same numbers as a table.
 */
export function DailyBarChart({ data, title }: { data: Point[]; title: string }) {
  const max = Math.max(...data.map((d) => d.earnings), 0);
  const best = data.findIndex((d) => d.earnings === max);
  const total = data.reduce((s, d) => s + d.earnings, 0);

  return (
    <figure className="rounded-xl border bg-card p-5">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-sans text-base font-semibold">{title}</span>
        <span className="text-sm text-muted-foreground">{formatNaira(total)} in total</span>
      </figcaption>

      {max === 0 ? (
        <p className="mt-6 rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No sales in this period yet. Your daily earnings will show here.
        </p>
      ) : (
        <div
          className="relative mt-14 h-48"
          role="img"
          aria-label={`${title}. Best day ${dayLabel(data[best].day)}: ${formatNaira(max)}.`}
        >
          {/* hairline grid at 0, 50% and 100% of the best day */}
          {[0, 0.5, 1].map((f) => (
            <div
              key={f}
              aria-hidden="true"
              className="absolute inset-x-0 border-t border-border"
              style={{ bottom: `${f * 100}%` }}
            >
              <span className="absolute -top-2.5 right-0 bg-card pl-1 text-[0.6875rem] text-muted-foreground tabular-nums">
                {f === 0 ? "₦0" : formatNaira(Math.round((max * f) / 100) * 100)}
              </span>
            </div>
          ))}
          <ol className="absolute inset-0 flex items-end gap-0.5 pr-14">
            {data.map((d) => {
              const h = (d.earnings / max) * 100;
              return (
                <li key={d.day} className="group relative flex h-full flex-1 items-end justify-center">
                  {/* hit target is the whole column, bigger than the bar */}
                  <button
                    type="button"
                    className="absolute inset-0 cursor-default rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                    aria-label={`${dayLabel(d.day)}: ${formatNaira(d.earnings)} from ${d.orders} orders`}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none w-full max-w-6 rounded-t-[4px] bg-chart-1 transition-opacity group-hover:opacity-80"
                    style={{ height: `${Math.max(h, d.earnings > 0 ? 2 : 0)}%` }}
                  />
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-md border bg-popover px-2 py-1 text-xs whitespace-nowrap shadow-sm group-focus-within:block group-hover:block"
                  >
                    <span className="block font-medium">{dayLabel(d.day)}</span>
                    {formatNaira(d.earnings)} · {d.orders} {d.orders === 1 ? "order" : "orders"}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
      {max > 0 && (
        <div aria-hidden="true" className="mt-2 flex justify-between pr-14 text-[0.6875rem] text-muted-foreground">
          <span>{dayLabel(data[0].day)}</span>
          <span>{dayLabel(data[data.length - 1].day)}</span>
        </div>
      )}

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Show as table</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="text-muted-foreground">
              <th className="py-1 font-medium">Day</th>
              <th className="py-1 text-right font-medium">Orders</th>
              <th className="py-1 text-right font-medium">Your earnings</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.day} className="border-t">
                <td className="py-1">{dayLabel(d.day)}</td>
                <td className="py-1 text-right tabular-nums">{d.orders}</td>
                <td className="py-1 text-right tabular-nums">{formatNaira(d.earnings)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
