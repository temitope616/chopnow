import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { sendEmail } from "@/lib/email";
import { formatNaira } from "@/lib/money";
import { ORDER_STATUS_LABELS } from "../transitions";
import type { OrderStatusValue } from "@/db/schema";

const site = () => process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

/**
 * Order emails. Sent through Resend when RESEND_API_KEY is set, otherwise
 * printed to the server log (see lib/email). Never throws: an email problem
 * must not undo an order.
 */
export async function sendOrderPlacedEmails(orderId: string): Promise<void> {
  try {
    const order = await db.query.orders.findFirst({
      where: eq(schema.orders.id, orderId),
      with: {
        customer: { columns: { name: true, email: true } },
        restaurant: { columns: { name: true, id: true } },
        items: true,
      },
    });
    if (!order) return;
    const lines = order.items
      .map((i) => `${i.quantity} × ${i.nameSnapshot} — ${formatNaira(i.lineTotalKobo)}`)
      .join("\n");
    await sendEmail({
      to: order.customer.email,
      subject: `Your ChopNow order ${order.orderNumber}`,
      text: `Hi ${order.customer.name.split(" ")[0]},\n\nThanks for ordering from ${order.restaurant.name}!\n\n${lines}\n\nTotal: ${formatNaira(order.totalKobo)} (${order.paymentMethod === "cash_on_delivery" ? "pay on delivery" : "paid online"})\n\nTrack your order: ${site()}/orders/${order.orderNumber}`,
    });
    const team = await db
      .select({ email: schema.user.email })
      .from(schema.restaurantMembers)
      .innerJoin(schema.user, eq(schema.user.id, schema.restaurantMembers.userId))
      .where(eq(schema.restaurantMembers.restaurantId, order.restaurant.id));
    await Promise.all(
      team.map((m) =>
        sendEmail({
          to: m.email,
          subject: `New order ${order.orderNumber}`,
          text: `You have a new order:\n\n${lines}\n\nAccept it here: ${site()}/vendor/orders`,
        }),
      ),
    );
  } catch (err) {
    console.error("[email] order placed", err);
  }
}

const EMAIL_STATUSES: OrderStatusValue[] = ["confirmed", "out_for_delivery", "delivered", "cancelled"];

export async function sendOrderStatusEmail(orderId: string, to: OrderStatusValue, reason?: string): Promise<void> {
  if (!EMAIL_STATUSES.includes(to)) return;
  try {
    const order = await db.query.orders.findFirst({
      where: eq(schema.orders.id, orderId),
      with: { customer: { columns: { name: true, email: true } } },
    });
    if (!order) return;
    await sendEmail({
      to: order.customer.email,
      subject: `Order ${order.orderNumber}: ${ORDER_STATUS_LABELS[to]}`,
      text: `Hi ${order.customer.name.split(" ")[0]},\n\nYour order is now: ${ORDER_STATUS_LABELS[to]}.${reason ? `\nReason: ${reason}` : ""}\n\n${site()}/orders/${order.orderNumber}`,
    });
  } catch (err) {
    console.error("[email] status", err);
  }
}
