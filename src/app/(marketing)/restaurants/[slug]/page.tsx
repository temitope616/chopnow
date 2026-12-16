import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Bike, Clock, MapPin, MessageSquare, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { Container } from "@/components/layout/container";
import { FavouriteButton } from "@/features/account/components/favourite-button";
import { isFavourite } from "@/features/account/server/favourites";
import { DemoBadge } from "@/components/shared/demo-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Rating } from "@/components/shared/rating";
import { StatusPill } from "@/components/shared/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { FoodCard } from "@/features/catalog/components/food-card";
import { illustrativeCover } from "@/config/food-photos";
import { FoodImage } from "@/features/catalog/components/food-image";
import { TrackRecentlyViewed } from "@/features/catalog/components/recently-viewed";
import { CardGridSkeleton } from "@/features/catalog/components/skeletons";
import { getDeliveryQuoter } from "@/features/catalog/delivery";
import { openState, WEEK_ORDER, WEEKDAY_LABELS } from "@/features/catalog/hours";
import { getRestaurantPage } from "@/features/catalog/queries";
import { formatNaira } from "@/lib/money";

export const metadata: Metadata = { title: "Restaurant" };

export default function RestaurantPage({ params }: PageProps<"/restaurants/[slug]">) {
  return (
    <Suspense fallback={<RestaurantSkeleton />}>
      <RestaurantContent params={params} />
    </Suspense>
  );
}

function RestaurantSkeleton() {
  return (
    <>
      <Skeleton className="h-48 w-full rounded-none sm:h-64" />
      <Container className="space-y-4 py-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-80" />
        <CardGridSkeleton count={8} aspect="aspect-[4/3]" cols="grid-cols-2 md:grid-cols-3 lg:grid-cols-4" />
      </Container>
    </>
  );
}

async function RestaurantContent({ params }: { params: PageProps<"/restaurants/[slug]">["params"] }) {
  const { slug } = await params;
  const [data, quoter] = await Promise.all([getRestaurantPage(slug.slice(0, 100)), getDeliveryQuoter()]);
  if (!data) notFound();
  const { restaurant: r, sections, items, reviews } = data;
  const open = openState(r.openingHours, r.isOpen, new Date());
  const delivery = quoter.quote(r.zoneId);

  const groups = [
    ...sections.map((s) => ({ id: s.id, name: s.name, items: items.filter((i) => i.menuSectionId === s.id) })),
    { id: "other", name: "More", items: items.filter((i) => !i.menuSectionId) },
  ].filter((g) => g.items.length > 0);

  return (
    <>
      <TrackRecentlyViewed
        slug={r.slug}
        name={r.name}
        area={r.area}
        image={r.coverUrl ?? illustrativeCover(r.name, r.cuisineTags)}
      />
      <div className="relative">
        <FoodImage
          src={r.coverUrl}
          fallbackSrc={illustrativeCover(r.name, r.cuisineTags)}
          alt={r.name}
          sizes="100vw"
          priority
          className="h-56 w-full sm:h-80"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/10 to-black/20"
        />
      </div>
      <Container className="relative -mt-16 py-6 sm:-mt-20">
        <header className="flex flex-col gap-4 border-b pb-6 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-semibold">{r.name}</h1>
              {r.isDemo && <DemoBadge />}
              <FavouriteButton restaurantId={r.id} initial={await isFavourite({ restaurantId: r.id })} label={r.name} />
            </div>
            <p className="mt-1 text-muted-foreground">{r.cuisineTags.join(" · ")}</p>
            {r.description && <p className="mt-3 max-w-2xl">{r.description}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
              <Rating average={r.ratingAvg} count={r.ratingCount} />
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" aria-hidden="true" /> {r.street}, {r.area}, {r.city}
              </span>
            </div>
          </div>
          <dl className="grid shrink-0 grid-cols-2 gap-3 rounded-xl border bg-card p-4 text-sm sm:min-w-80">
            <div className="col-span-2 flex items-center justify-between">
              <dt className="sr-only">Status</dt>
              <dd>
                <StatusPill tone={open.open ? "success" : "neutral"}>{open.open ? "Open now" : "Closed"}</StatusPill>
              </dd>
              <dd className="text-muted-foreground">{open.label}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-muted-foreground">
                <Bike className="size-4" aria-hidden="true" /> Delivery
              </dt>
              <dd className="font-medium">
                {formatNaira(delivery.feeKobo)}
                {delivery.estimated && (
                  <span className="block text-xs font-normal text-muted-foreground">Pick your area for exact fee</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-muted-foreground">
                <Clock className="size-4" aria-hidden="true" /> Delivery time
              </dt>
              <dd className="font-medium">
                {r.prepTimeMin + 10}–{r.prepTimeMin + 25} min
              </dd>
            </div>
            {r.minOrderKobo > 0 && (
              <div className="col-span-2">
                <dt className="inline text-muted-foreground">Minimum order: </dt>
                <dd className="inline font-medium">{formatNaira(r.minOrderKobo)}</dd>
              </div>
            )}
          </dl>
        </header>

        {groups.length > 1 && (
          <nav
            aria-label="Menu sections"
            className="sticky top-16 z-20 -mx-4 flex scrollbar-none gap-2 overflow-x-auto border-b bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:px-0"
          >
            {groups.map((g) => (
              <a
                key={g.id}
                href={`#section-${g.id}`}
                className="shrink-0 rounded-full border bg-card px-3 py-1.5 text-sm hover:bg-muted"
              >
                {g.name}
              </a>
            ))}
          </nav>
        )}

        <div className="grid gap-10 py-8 lg:grid-cols-[1fr_18rem]">
          <div className="space-y-10">
            {groups.length === 0 ? (
              <EmptyState
                icon={UtensilsCrossed}
                title="No menu yet"
                description="This restaurant hasn't added meals yet."
              />
            ) : (
              groups.map((g) => (
                <section key={g.id} id={`section-${g.id}`} className="scroll-mt-32">
                  <h2 className="mb-4 text-xl font-semibold">{g.name}</h2>
                  <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
                    {g.items.map((item) => (
                      <FoodCard key={item.id} food={item} showRestaurant={false} />
                    ))}
                  </div>
                </section>
              ))
            )}

            <section aria-labelledby="reviews-heading">
              <h2 id="reviews-heading" className="mb-4 text-xl font-semibold">
                Reviews
              </h2>
              {reviews.length === 0 ? (
                <EmptyState
                  icon={MessageSquare}
                  title="No reviews yet"
                  description="Customers can review this restaurant after their order is delivered."
                />
              ) : (
                <ul className="space-y-3">
                  {reviews.map((rv) => (
                    <li key={rv.id} className="rounded-xl border bg-card p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{rv.name.split(" ")[0]}</span>
                        <span className="text-sm text-pepper-strong" aria-label={`${rv.rating} out of 5`}>
                          {"★".repeat(rv.rating)}
                          <span className="text-muted-foreground/40">{"★".repeat(5 - rv.rating)}</span>
                        </span>
                      </div>
                      {rv.comment && <p className="mt-2 text-sm">{rv.comment}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <section className="rounded-xl border bg-card p-4">
              <h2 className="mb-3 font-sans text-sm font-semibold tracking-normal">Opening hours</h2>
              <dl className="space-y-1.5 text-sm">
                {WEEK_ORDER.map((d) => (
                  <div key={d} className="flex justify-between">
                    <dt className="text-muted-foreground">{WEEKDAY_LABELS[d]}</dt>
                    <dd className="tabular-nums">
                      {r.openingHours[d] ? `${r.openingHours[d].open}–${r.openingHours[d].close}` : "Closed"}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
            <Link
              href="/cart"
              className="flex items-center justify-center gap-2 rounded-xl border bg-card p-4 text-sm font-medium hover:bg-muted"
            >
              <ShoppingBag className="size-4" aria-hidden="true" /> View cart
            </Link>
          </aside>
        </div>
      </Container>
    </>
  );
}
