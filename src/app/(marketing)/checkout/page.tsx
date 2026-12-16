import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";
import { listAddresses } from "@/features/account/server/addresses";
import { getDeliveryAreas } from "@/features/catalog/delivery";
import { paystackEnabled } from "@/features/payments/paystack";
import { CheckoutView } from "@/features/checkout/components/checkout-view";
import { requireUser } from "@/lib/dal";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <Container className="py-8 sm:py-10">
      <h1 className="mb-6 text-3xl font-semibold">Checkout</h1>
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <CheckoutContent />
      </Suspense>
    </Container>
  );
}

async function CheckoutContent() {
  const user = await requireUser("/checkout");
  const [addresses, areas] = await Promise.all([listAddresses(user.id), getDeliveryAreas()]);
  return <CheckoutView addresses={addresses} areas={areas} paystackEnabled={paystackEnabled()} />;
}
