import type { Metadata } from "next";
import Image from "next/image";
import { InfoPage } from "@/components/layout/info-page";
import credits from "@/config/food-photo-credits.json";

export const metadata: Metadata = { title: "Photo credits" };
export const instant = true;

type Credit = { title: string; author: string; license: string; licenseUrl: string; source: string };

export default function CreditsPage() {
  const entries = Object.entries(credits as Record<string, Credit>);
  return (
    <InfoPage
      title="Photo credits"
      intro="Where a restaurant hasn't uploaded its own photos yet, ChopNow shows illustrative photos of the dish, marked “Illustrative photo”. They come from Wikimedia Commons under the licences below."
    >
      <ul className="grid gap-3 sm:grid-cols-2">
        {entries.map(([key, c]) => (
          <li key={key} className="flex gap-3 rounded-xl border bg-card p-3">
            <span className="relative size-16 shrink-0 overflow-hidden rounded-lg">
              <Image src={`/food/${key}.webp`} alt="" fill sizes="64px" className="object-cover" />
            </span>
            <span className="min-w-0 text-sm">
              <a
                href={c.source}
                target="_blank"
                rel="noopener noreferrer"
                className="block truncate font-medium text-primary underline-offset-4 hover:underline"
              >
                {c.title}
              </a>
              <span className="block truncate text-muted-foreground">By {c.author}</span>
              <span className="block text-muted-foreground">
                {c.licenseUrl ? (
                  <a
                    href={c.licenseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline-offset-4 hover:underline"
                  >
                    {c.license}
                  </a>
                ) : (
                  c.license
                )}
                {" · cropped and resized"}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </InfoPage>
  );
}
