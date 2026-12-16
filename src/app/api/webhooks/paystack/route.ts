import { confirmPayment, validWebhookSignature, verifyWithPaystack } from "@/features/payments/paystack";

/**
 * Paystack webhook. Rejects anything without a valid signature, then
 * re-verifies the transaction with Paystack before touching the order.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  if (!validWebhookSignature(raw, request.headers.get("x-paystack-signature"))) {
    return new Response("invalid signature", { status: 401 });
  }
  let event: { event?: string; data?: { reference?: string; id?: number } };
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("bad request", { status: 400 });
  }
  if (event.event === "charge.success" && event.data?.reference) {
    try {
      const verified = await verifyWithPaystack(event.data.reference);
      await confirmPayment(verified, event.data.id ? `paystack:${event.data.id}` : undefined);
    } catch (err) {
      console.error("[paystack webhook]", err);
      return new Response("retry", { status: 500 }); // Paystack retries
    }
  }
  return new Response("ok");
}
