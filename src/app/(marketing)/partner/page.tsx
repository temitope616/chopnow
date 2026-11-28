import type { Metadata } from "next";
import { Suspense } from "react";
import { InfoPage } from "@/components/layout/info-page";
import { Skeleton } from "@/components/ui/skeleton";
import { ContactDetails } from "@/features/platform/contact";

export const metadata: Metadata = { title: "Partner with ChopNow" };
export const instant = true;

export default function PartnerPage() {
  return (
    <InfoPage
      title="Partner with ChopNow"
      intro="Reach more customers in Lagos and manage orders from one simple dashboard."
    >
      <h2>What you get</h2>
      <ul>
        <li>Your own restaurant page with your menu, photos, prices and opening hours.</li>
        <li>A dashboard to accept orders, update preparation status and mark meals sold out.</li>
        <li>Delivery handled by ChopNow riders.</li>
        <li>Clear earnings: you see the commission on every order.</li>
      </ul>
      <h2>How it works</h2>
      <ul>
        <li>
          ChopNow keeps a commission on the food subtotal of each order. The current rate is shared during onboarding.
        </li>
        <li>Earnings are paid out weekly by bank transfer.</li>
      </ul>
      <h2>Get started</h2>
      <p>Contact our partnerships team with your restaurant name, address and a phone number:</p>
      <Suspense fallback={<Skeleton className="h-14 w-64" />}>
        <ContactDetails fallback="Partnership contacts will be listed here soon." />
      </Suspense>
    </InfoPage>
  );
}
