import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/layout/info-page";

export const metadata: Metadata = { title: "About ChopNow" };
export const instant = true;

export default function AboutPage() {
  return (
    <InfoPage title="About ChopNow" intro="Your cravings. Your Nigerian favourites. Delivered.">
      <p>
        ChopNow is a food ordering and delivery service built for Lagos. We bring together local restaurants, from buka
        favourites to grills and breakfast spots, so you can order the Nigerian meals you love and know exactly what
        you&apos;ll pay before you checkout.
      </p>
      <h2>What we care about</h2>
      <ul>
        <li>Clear prices: meal prices, delivery fees and service fees are shown before you order.</li>
        <li>Local kitchens: we work with restaurants across Lagos and help them reach new customers.</li>
        <li>Honest updates: you see each step of your order, from the kitchen to your door.</li>
      </ul>
      <h2>Where we deliver</h2>
      <p>
        We&apos;re starting in Lagos, including Yaba, Surulere, Ikeja, Lekki, Ajah, Victoria Island, Festac and Ojo,
        with more Nigerian cities to follow.
      </p>
      <h2>Work with us</h2>
      <p>
        Own a restaurant? <Link href="/partner">Partner with ChopNow</Link>. Want to deliver?{" "}
        <Link href="/ride">Ride with us</Link>.
      </p>
      <p className="text-sm text-muted-foreground">
        Restaurants marked &quot;Demo restaurant&quot; are sample listings used while ChopNow is being built. They
        aren&apos;t real businesses yet.
      </p>
    </InfoPage>
  );
}
