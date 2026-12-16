import type { Metadata } from "next";
import { Suspense } from "react";
import { InfoPage } from "@/components/layout/info-page";
import { Skeleton } from "@/components/ui/skeleton";
import { RiderApply } from "@/features/account/components/apply-section";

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
      <h2>Apply now</h2>
      <Suspense fallback={<Skeleton className="h-48 rounded-2xl" />}>
        <RiderApply />
      </Suspense>
    </InfoPage>
  );
}
