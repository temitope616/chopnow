import "server-only";
import { guardedAction } from "@/features/admin/server/action";
import { requireVendor } from "./access";

/**
 * Every restaurant-dashboard action: re-checks team membership on the server,
 * validates input, and hands the handler the caller's restaurant. Handlers
 * must scope every query to `ctx.restaurant.id`.
 */
export const vendorAction = guardedAction(requireVendor);

export { ActionError, type ActionResult } from "@/features/admin/server/action";
