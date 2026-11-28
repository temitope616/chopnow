import { StatusPill } from "@/components/shared/status-badge";
import type { RestaurantStatusValue } from "@/db/schema";

const map: Record<RestaurantStatusValue, { label: string; tone: "success" | "warning" | "danger" | "neutral" }> = {
  approved: { label: "Approved", tone: "success" },
  pending_review: { label: "Pending review", tone: "warning" },
  rejected: { label: "Rejected", tone: "danger" },
  suspended: { label: "Suspended", tone: "danger" },
};

export function RestaurantStatusBadge({ status }: { status: RestaurantStatusValue }) {
  const s = map[status];
  return <StatusPill tone={s.tone}>{s.label}</StatusPill>;
}

export const RESTAURANT_STATUS_OPTIONS = Object.entries(map).map(([value, { label }]) => ({ value, label }));
