import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { TicketPercent } from "lucide-react";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { OfferCard } from "@/features/catalog/components/offer-card";
import { CardGridSkeleton } from "@/features/catalog/components/skeletons";
import { getActiveOffers } from "@/features/catalog/queries";

export const metadata: Metadata = { title: "Offers", description: "Discount codes you can use on ChopNow today." };
export const instant = true;

export default function OffersPage() {
  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-3xl font-semibold">Offers</h1>
      <p className="mt-1 text-muted-foreground">Codes you can use at checkout today. Each one shows its terms.</p>
      <div className="mt-6">
        <Suspense fallback={<CardGridSkeleton count={3} aspect="aspect-[3/1]" />}>
          <OfferList />
        </Suspense>
      </div>
    </Container>
  );
}

async function OfferList() {
  await connection();
  const offers = await getActiveOffers(30);
  if (offers.length === 0) {
    return (
      <EmptyState
        icon={TicketPercent}
        title="No offers right now"
        description="New deals appear here as soon as they go live."
      />
    );
  }
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {offers.map((o) => (
        <OfferCard key={o.id} offer={o} />
      ))}
    </div>
  );
}
