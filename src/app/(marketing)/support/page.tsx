import type { Metadata } from "next";
import { Suspense } from "react";
import { InfoPage } from "@/components/layout/info-page";
import { Skeleton } from "@/components/ui/skeleton";
import { ContactDetails } from "@/features/platform/contact";

export const metadata: Metadata = { title: "Customer support" };
export const instant = true;

const faqs = [
  {
    q: "How is the delivery fee worked out?",
    a: "It depends on the restaurant's area and yours. Pick your area at the top of the page and every restaurant shows the exact fee.",
  },
  {
    q: "Can I order from two restaurants at once?",
    a: "Not yet. Each order comes from one restaurant so it arrives hot and together. Finish one order, then start another.",
  },
  {
    q: "How do I pay?",
    a: "Online with Paystack (card, bank transfer or USSD), or cash on delivery where it's available.",
  },
  {
    q: "Can I cancel my order?",
    a: "Yes, until the restaurant confirms it. After that, contact support and we'll do our best to help.",
  },
  {
    q: 'What does "Demo restaurant" mean?',
    a: "It's a sample listing used while ChopNow is being built. It isn't a real business yet.",
  },
];

export default function SupportPage() {
  return (
    <InfoPage title="Customer support" intro="Answers to common questions, and how to reach us.">
      <div className="divide-y rounded-xl border bg-card">
        {faqs.map((f) => (
          <details key={f.q} className="group p-4">
            <summary className="cursor-pointer list-none font-medium marker:hidden">{f.q}</summary>
            <p className="mt-2 text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </div>
      <h2>Contact support</h2>
      <Suspense fallback={<Skeleton className="h-14 w-64" />}>
        <ContactDetails fallback="Support contacts will be listed here soon. Signed-in customers will also be able to open a support request from their account." />
      </Suspense>
    </InfoPage>
  );
}
