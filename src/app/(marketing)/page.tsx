import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";

export const instant = true;

/**
 * The homepage is the hero copy for now. Phase 4 adds search, categories,
 * restaurants, meals and offers, all read from the database.
 */
export default function HomePage() {
  return (
    <section className="border-b bg-sand/60">
      <Container className="py-16 sm:py-24">
        <p className="text-sm font-medium text-pepper-strong">Now delivering across Lagos</p>
        <h1 className="mt-3 max-w-2xl text-4xl leading-[1.08] font-semibold sm:text-5xl">
          Good food. Great taste. Delivered to your door.
        </h1>
        <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
          From steaming jollof rice to freshly prepared amala, discover the meals you love from restaurants around you.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button size="lg" variant="pepper" asChild>
            <Link href="/explore">
              Explore food <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/partner">Partner with ChopNow</Link>
          </Button>
        </div>
      </Container>
    </section>
  );
}
