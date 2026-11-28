import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { InfoPage } from "@/components/layout/info-page";
import { Skeleton } from "@/components/ui/skeleton";
import { ContactDetails } from "@/features/platform/contact";

export const metadata: Metadata = { title: "Contact us" };
export const instant = true;

export default function ContactPage() {
  return (
    <InfoPage title="Contact us" intro="We're here to help with orders, partnerships and anything else.">
      <Suspense fallback={<Skeleton className="h-14 w-64" />}>
        <ContactDetails fallback="Our support contacts will be listed here soon." />
      </Suspense>
      <h2>Already ordered?</h2>
      <p>
        For help with an order, see <Link href="/support">Customer support</Link>. Have your order number ready (it
        starts with CN-).
      </p>
      <h2>Restaurants and riders</h2>
      <p>
        See <Link href="/partner">Partner with us</Link> or <Link href="/ride">Ride with ChopNow</Link>.
      </p>
    </InfoPage>
  );
}
