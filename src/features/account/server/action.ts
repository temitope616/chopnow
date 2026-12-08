import "server-only";
import { guardedAction } from "@/features/admin/server/action";
import { requireUser } from "@/lib/dal";

/** Every customer-account action: must be signed in; handlers scope queries to `user.id`. */
export const customerAction = guardedAction(() => requireUser());

export { ActionError, type ActionResult } from "@/features/admin/server/action";
