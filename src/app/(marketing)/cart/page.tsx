import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { CartView } from "@/features/cart/components/cart-view";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };
export const instant = true;

export default function CartPage() {
  return (
    <Container className="py-8 sm:py-10">
      <h1 className="mb-6 text-3xl font-semibold">Your cart</h1>
      <CartView />
    </Container>
  );
}
