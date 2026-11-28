import type { OrderStatusValue } from "@/db/schema";

/** The forward path every order follows (see the Phase 1 state machine). */
export const ORDER_FLOW: OrderStatusValue[] = [
  "pending_payment",
  "placed",
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "rider_assigned",
  "out_for_delivery",
  "delivered",
];

export type Actor = "admin" | "restaurant" | "rider" | "customer" | "system";

/** Who may move an order INTO each status (forward moves only). */
const FORWARD_ACTORS: Partial<Record<OrderStatusValue, Actor[]>> = {
  placed: ["system", "admin"], // payment verified / COD; admin can confirm a manual payment
  confirmed: ["restaurant", "admin"],
  preparing: ["restaurant", "admin"],
  ready_for_pickup: ["restaurant", "admin"],
  rider_assigned: ["admin", "system"], // happens through rider assignment
  out_for_delivery: ["rider", "admin"],
  delivered: ["rider", "admin"],
};

/** Statuses from which each actor may cancel. */
const CANCELLABLE_FROM: Record<Actor, OrderStatusValue[]> = {
  customer: ["pending_payment", "placed"],
  restaurant: ["placed", "confirmed"],
  admin: ["pending_payment", "placed", "confirmed", "preparing", "ready_for_pickup", "rider_assigned"],
  system: ["pending_payment"],
  rider: [],
};

export function nextStatus(current: OrderStatusValue): OrderStatusValue | null {
  const i = ORDER_FLOW.indexOf(current);
  return i >= 0 && i < ORDER_FLOW.length - 1 ? ORDER_FLOW[i + 1] : null;
}

export function canTransition(from: OrderStatusValue, to: OrderStatusValue, actor: Actor): boolean {
  if (to === "cancelled") return CANCELLABLE_FROM[actor].includes(from);
  if (nextStatus(from) !== to) return false; // one step forward at a time
  return FORWARD_ACTORS[to]?.includes(actor) ?? false;
}

export const ORDER_STATUS_LABELS: Record<OrderStatusValue, string> = {
  pending_payment: "Awaiting payment",
  placed: "Order placed",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready_for_pickup: "Ready for pickup",
  rider_assigned: "Rider assigned",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
