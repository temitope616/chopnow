import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { InfoPage } from "@/components/layout/info-page";
import { Skeleton } from "@/components/ui/skeleton";
import { ContactDetails } from "@/features/platform/contact";

export const metadata: Metadata = { title: "Ride with ChopNow" };
export const instant = true;

export default function RidePage() {
  return (
    <InfoPage title="Ride with ChopNow" intro="Deliver meals across Lagos on your own schedule.">
      <h2>What you need</h2>
      <ul>
        <li>A motorcycle, bicycle or car, and a valid licence where required.</li>
        <li>A smartphone with data.</li>
        <li>A ChopNow account.</li>
      </ul>
      <h2>How to join</h2>
      <ul>
        <li>
          <Link href="/signup">Create a ChopNow account</Link>.
        </li>
        <li>Contact us with your name, the email you signed up with, your vehicle and your area.</li>
        <li>Once approved, you&apos;ll see your deliveries in the rider dashboard.</li>
      </ul>
      <Suspense fallback={<Skeleton className="h-14 w-64" />}>
        <ContactDetails fallback="Rider recruitment contacts will be listed here soon." />
      </Suspense>
    </InfoPage>
  );
}
