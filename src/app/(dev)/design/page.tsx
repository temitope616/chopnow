import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Container } from "@/components/layout/container";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { DemoBadge } from "@/components/shared/demo-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Price } from "@/components/shared/price";
import { Rating } from "@/components/shared/rating";
import { SectionHeading } from "@/components/shared/section-heading";
import { ORDER_STATUSES, OrderStatusBadge, StatusPill } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ColorSwatches } from "./_components/color-swatches";
import { DesignSection } from "./_components/design-section";
import { FormDemo } from "./_components/form-demo";
import { OverlayDemos } from "./_components/overlay-demos";

export const instant = true;

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

const sections = [
  ["colours", "Colours"],
  ["type", "Typography"],
  ["buttons", "Buttons"],
  ["forms", "Forms"],
  ["badges", "Badges and status"],
  ["commerce", "Price and rating"],
  ["states", "Empty and loading states"],
  ["overlays", "Overlays and feedback"],
  ["navigation", "Tabs"],
] as const;

export default function DesignPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Container className="py-10">
          <SectionHeading
            as="h1"
            title="ChopNow design system"
            description="Every primitive the app is built from. Resize to 360px to check mobile."
            action={
              <Button variant="outline" size="sm" asChild>
                <Link href="/design/dashboard">
                  Dashboard shell <ArrowRight data-icon="inline-end" />
                </Link>
              </Button>
            }
          />
          <nav aria-label="Sections" className="mt-6 flex scrollbar-none gap-2 overflow-x-auto pb-2">
            {sections.map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className="shrink-0 rounded-full border bg-card px-3 py-1.5 text-sm hover:bg-muted"
              >
                {label}
              </a>
            ))}
          </nav>

          <DesignSection id="colours" title="Colours">
            <ColorSwatches />
          </DesignSection>

          <DesignSection id="type" title="Typography">
            <div className="space-y-4">
              <p className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
                Fraunces display, for headlines
              </p>
              <h2 className="text-2xl font-semibold">Section heading · 28px</h2>
              <h3 className="text-lg font-semibold">Card heading · 18px</h3>
              <p className="max-w-prose text-base">
                Inter for body text and UI. Smoky party jollof, served with fried plantain and peppered chicken. Prices
                use tabular figures: <span className="tabular-nums">₦2,500 · ₦12,800</span>.
              </p>
              <p className="text-sm text-muted-foreground">Muted supporting text · 14px</p>
            </div>
          </DesignSection>

          <DesignSection id="buttons" title="Buttons">
            <div className="flex flex-wrap items-center gap-3">
              <Button>Primary</Button>
              <Button variant="pepper">
                <Plus data-icon="inline-start" /> Add to cart
              </Button>
              <Button variant="outline">Outline</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">
                <Trash2 data-icon="inline-start" /> Remove
              </Button>
              <Button variant="link">Link</Button>
              <Button disabled>Disabled</Button>
              <Button disabled>
                <Spinner /> Placing order…
              </Button>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button size="sm">Small · 36px</Button>
              <Button>Default · 40px</Button>
              <Button size="lg">Large · 48px</Button>
              <Button size="icon" variant="outline" aria-label="Cart">
                <ShoppingBag />
              </Button>
            </div>
          </DesignSection>

          <DesignSection id="forms" title="Forms">
            <p className="mb-4 max-w-prose text-sm text-muted-foreground">
              Submit empty to see validation. The phone field accepts any common Nigerian format and normalises it.
            </p>
            <FormDemo />
          </DesignSection>

          <DesignSection id="badges" title="Badges and status">
            <div className="flex flex-wrap gap-2">
              {ORDER_STATUSES.map((s) => (
                <OrderStatusBadge key={s} status={s} />
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <StatusPill tone="success">Open now</StatusPill>
              <StatusPill tone="neutral">Closed</StatusPill>
              <DemoBadge />
              <Badge>Featured</Badge>
              <Badge variant="secondary">Yoruba</Badge>
              <Badge variant="outline">Student friendly</Badge>
            </div>
          </DesignSection>

          <DesignSection id="commerce" title="Price and rating">
            <div className="flex flex-wrap items-center gap-6">
              <Price kobo={250_000} className="text-lg" />
              <Price kobo={200_000} compareAtKobo={250_000} className="text-lg text-pepper-strong" />
              <Rating average={4.6} count={128} />
              <Rating average={null} count={0} />
            </div>
          </DesignSection>

          <DesignSection id="states" title="Empty and loading states">
            <div className="grid gap-6 md:grid-cols-2">
              <EmptyState
                icon={ShoppingBag}
                title="Your cart is empty"
                description="Add a meal from any restaurant to get started."
                action={
                  <Button asChild>
                    <Link href="/explore">Explore food</Link>
                  </Button>
                }
              />
              <div
                className="space-y-3 rounded-xl border bg-card p-4"
                aria-busy="true"
                aria-label="Loading restaurants"
              >
                <Skeleton className="aspect-[16/9] w-full rounded-lg" />
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          </DesignSection>

          <DesignSection id="overlays" title="Overlays and feedback">
            <OverlayDemos />
          </DesignSection>

          <DesignSection id="navigation" title="Tabs">
            <Tabs defaultValue="rice" className="max-w-md">
              <TabsList>
                <TabsTrigger value="rice">Rice</TabsTrigger>
                <TabsTrigger value="swallow">Swallow</TabsTrigger>
                <TabsTrigger value="grills">Grills</TabsTrigger>
              </TabsList>
              <TabsContent value="rice" className="text-sm text-muted-foreground">
                Restaurant menu sections use tabs on mobile.
              </TabsContent>
              <TabsContent value="swallow" className="text-sm text-muted-foreground">
                Amala, eba, pounded yam, semo.
              </TabsContent>
              <TabsContent value="grills" className="text-sm text-muted-foreground">
                Suya, grilled fish, peppered turkey.
              </TabsContent>
            </Tabs>
          </DesignSection>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
