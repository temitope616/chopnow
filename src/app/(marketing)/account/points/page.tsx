import Link from "next/link";
import { Suspense } from "react";
import { Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MAX_POINTS_SHARE_BPS, MIN_POINTS_TO_REDEEM } from "@/features/checkout/totals";
import { getPointsBalance, getPointsHistory } from "@/features/loyalty/server";
import { requireUser } from "@/lib/dal";
import { formatNaira } from "@/lib/money";

export const metadata = { title: "ChopPoints" };

const dateFormat = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeZone: "Africa/Lagos" });
const reasonLabel: Record<string, string> = {
  earned: "Earned on order",
  redeemed: "Used on order",
  refunded: "Returned (order cancelled)",
};

export default function PointsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
      <Points />
    </Suspense>
  );
}

async function Points() {
  const u = await requireUser("/account/points");
  const [balance, history] = await Promise.all([getPointsBalance(u.id), getPointsHistory(u.id)]);
  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_1fr] lg:items-start">
      <section className="rounded-2xl border bg-gradient-to-br from-pepper-soft to-forest-soft p-6">
        <Gift className="size-8 text-pepper" aria-hidden="true" />
        <p className="mt-4 text-sm text-muted-foreground">Your ChopPoints</p>
        <p className="text-4xl font-semibold tabular-nums">{balance.toLocaleString("en-NG")}</p>
        <p className="mt-1 text-sm">Worth {formatNaira(balance * 100)} off your next orders.</p>
        <ul className="mt-5 space-y-1.5 text-sm text-muted-foreground">
          <li>• Earn 1 point for every ₦100 of food, once your order is delivered.</li>
          <li>• 1 point = ₦1 off. Use them at checkout from {MIN_POINTS_TO_REDEEM} points.</li>
          <li>• Points can pay up to {MAX_POINTS_SHARE_BPS / 100}% of the food in an order.</li>
        </ul>
        <Button asChild className="mt-5" variant="pepper">
          <Link href="/explore">Order and earn</Link>
        </Button>
      </section>
      <section>
        <h2 className="mb-3 text-lg font-semibold">History</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No points yet. They&apos;re added automatically when an order is delivered.
          </p>
        ) : (
          <ul className="divide-y rounded-xl border bg-card">
            {history.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 p-4 text-sm">
                <span>
                  <span className="block font-medium">{reasonLabel[h.reason] ?? h.reason}</span>
                  <span className="text-muted-foreground">
                    {h.orderNumber && (
                      <Link href={`/orders/${h.orderNumber}`} className="font-mono hover:underline">
                        {h.orderNumber}
                      </Link>
                    )}{" "}
                    · {dateFormat.format(h.createdAt)}
                  </span>
                </span>
                <span
                  className={h.points > 0 ? "font-semibold text-success tabular-nums" : "font-semibold tabular-nums"}
                >
                  {h.points > 0 ? "+" : ""}
                  {h.points}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
