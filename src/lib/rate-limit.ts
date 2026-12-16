import "server-only";
import { ActionError } from "@/features/admin/server/action";

/**
 * Fixed-window rate limit. Uses Upstash Redis (REST API, no SDK) when
 * UPSTASH_REDIS_REST_URL / _TOKEN are set, so limits hold across all Vercel
 * instances. Without them it falls back to a per-instance memory counter,
 * which still stops bursts from one visitor in local dev.
 */
const memory = new Map<string, { count: number; resetAt: number }>();

export async function rateLimit(key: string, limit: number, windowSeconds: number): Promise<void> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  let count: number;
  if (url && token) {
    try {
      const res = await fetch(`${url}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify([
          ["INCR", `rl:${key}`],
          ["EXPIRE", `rl:${key}`, String(windowSeconds), "NX"],
        ]),
        cache: "no-store",
      });
      const data = (await res.json()) as { result: number }[];
      count = Number(data[0]?.result ?? 0);
    } catch {
      return; // never block customers because the limiter is down
    }
  } else {
    const now = Date.now();
    const entry = memory.get(key);
    if (!entry || entry.resetAt < now) memory.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    else entry.count++;
    count = memory.get(key)!.count;
  }
  if (count > limit) throw new ActionError("You're doing that too often. Please wait a little and try again.");
}
