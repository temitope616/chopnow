import { NextResponse } from "next/server";
import { confirmPayment, verifyWithPaystack } from "@/features/payments/paystack";

/** Paystack sends the customer back here. Verify on the server, then show the order. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const reference = url.searchParams.get("reference") ?? url.searchParams.get("trxref");
  if (!reference || reference.length > 100) return NextResponse.redirect(new URL("/account/orders", url));
  try {
    const result = await confirmPayment(await verifyWithPaystack(reference));
    if (!result) return NextResponse.redirect(new URL("/account/orders", url));
    return NextResponse.redirect(
      new URL(`/orders/${result.orderNumber}${result.paid ? "?placed=1" : "?payment=failed"}`, url),
    );
  } catch (err) {
    console.error("[paystack callback]", err);
    return NextResponse.redirect(new URL("/account/orders?payment=check", url));
  }
}
