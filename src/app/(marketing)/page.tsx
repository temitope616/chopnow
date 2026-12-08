import Link from "next/link";
import { Suspense } from "react";
import { Bike, CreditCard, Search, Utensils } from "lucide-react";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CategoriesSection,
  HeroPicks,
  OffersSection,
  PopularMeals,
  PopularRestaurants,
} from "@/features/catalog/components/home-sections";
import { CardGridSkeleton, TileRowSkeleton } from "@/features/catalog/components/skeletons";
import { LocationSelector } from "@/features/location/components/location-selector";
import { AsciiSteam } from "@/components/fx/ascii-steam";
import { TiltCard } from "@/components/fx/tilt-card";
import { VenomButton } from "@/components/fx/venom-button";
import { DishMarquee } from "@/features/catalog/components/dish-marquee";
import { HeroCollage, RevealHeadline } from "@/features/catalog/components/hero-collage";

export const instant = true;

const steps = [
  {
    icon: Search,
    title: "Discover food",
    text: "Browse restaurants and meals around you, with prices and delivery fees up front.",
  },
  {
    icon: Utensils,
    title: "Place your order",
    text: "Pick your options, add notes for the kitchen and choose where it's going.",
  },
  {
    icon: CreditCard,
    title: "Make payment",
    text: "Pay securely online with Paystack, or with cash on delivery where available.",
  },
  {
    icon: Bike,
    title: "Receive your food",
    text: "Follow each step, from the kitchen to your door, on your order page.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden border-b bg-sand/60">
        {/* soft animated gradient field */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 -right-40 size-[38rem] animate-[spin_40s_linear_infinite] rounded-full bg-[conic-gradient(from_0deg,var(--pepper-soft),transparent_40%,var(--forest-soft),transparent_80%)] opacity-80 blur-3xl motion-reduce:animate-none"
        />
        <Container className="relative grid gap-10 py-10 sm:py-14 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border bg-card/80 px-3 py-1 text-sm font-medium text-pepper-strong shadow-sm backdrop-blur">
              <span
                className="size-2 animate-pulse rounded-full bg-pepper motion-reduce:animate-none"
                aria-hidden="true"
              />
              Now delivering across Lagos
            </p>
            <RevealHeadline
              text="Good food. Great taste. Delivered to your door."
              className="mt-4 max-w-2xl text-[2.6rem] leading-[1.08] font-semibold tracking-tight sm:text-6xl"
            />
            <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
              From steaming jollof rice to freshly prepared amala, discover the meals you love from restaurants around
              you.
            </p>
            <form
              action="/explore"
              className="mt-8 flex max-w-xl flex-col gap-2 rounded-2xl border bg-card p-2 shadow-sm sm:flex-row sm:items-center"
            >
              <LocationSelector className="h-11 max-w-none sm:w-52" />
              <div className="relative flex-1">
                <Search
                  className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  name="q"
                  placeholder="Search jollof, suya, amala…"
                  aria-label="Search for food"
                  className="border-0 bg-transparent pl-9 shadow-none focus-visible:ring-0"
                />
              </div>
              <Button type="submit" variant="pepper" size="lg">
                Explore food
              </Button>
            </form>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <VenomButton href="/restaurants">Browse restaurants</VenomButton>
              <Link href="/offers" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                See today&apos;s offers
              </Link>
            </div>
          </div>
          <HeroCollage />
        </Container>
        <DishMarquee />
      </section>

      <Container className="relative z-10 -mt-6 sm:-mt-10">
        <TiltCard className="group mx-auto max-w-3xl rounded-2xl">
          <Suspense fallback={<Skeleton className="h-40 rounded-2xl" />}>
            <HeroPicks />
          </Suspense>
        </TiltCard>
      </Container>

      <Container className="space-y-14 py-12 sm:py-16">
        <section>
          <SectionHeading title="What are you craving?" className="mb-5" />
          <Suspense fallback={<TileRowSkeleton />}>
            <CategoriesSection />
          </Suspense>
        </section>

        <Suspense fallback={<CardGridSkeleton />}>
          <PopularRestaurants />
        </Suspense>

        <Suspense
          fallback={
            <CardGridSkeleton count={8} aspect="aspect-[4/3]" cols="grid-cols-2 md:grid-cols-3 lg:grid-cols-4" />
          }
        >
          <PopularMeals />
        </Suspense>

        <Suspense fallback={null}>
          <OffersSection />
        </Suspense>

        <section
          aria-labelledby="how-heading"
          className="rounded-2xl bg-primary px-6 py-10 text-primary-foreground sm:px-10 dark:border dark:border-border dark:bg-sidebar dark:[--primary-foreground:var(--foreground)]"
        >
          <h2 id="how-heading" className="text-2xl font-semibold sm:text-[1.75rem]">
            How ChopNow works
          </h2>
          <div className="mt-8 grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            <ol className="grid gap-8 sm:grid-cols-2">
              {steps.map((s, i) => (
                <li key={s.title}>
                  <span className="flex size-11 items-center justify-center rounded-full bg-primary-foreground/10">
                    <s.icon className="size-5 text-pepper" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-sans text-base font-semibold tracking-normal">
                    {i + 1}. {s.title}
                  </h3>
                  <p className="mt-1 text-sm text-primary-foreground/75">{s.text}</p>
                </li>
              ))}
            </ol>
            <AsciiSteam className="hidden font-mono text-[11px] leading-[1.15] text-primary-foreground/80 select-none lg:block" />
          </div>
        </section>

        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border bg-card p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="text-xl font-semibold">Own a restaurant in Lagos?</h2>
            <p className="mt-1 text-muted-foreground">
              Reach new customers and manage orders from one simple dashboard.
            </p>
          </div>
          <Button size="lg" asChild>
            <Link href="/partner">Partner with ChopNow</Link>
          </Button>
        </section>
      </Container>
    </>
  );
}
