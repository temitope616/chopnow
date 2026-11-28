import type { Metadata } from "next";
import { InfoPage } from "@/components/layout/info-page";

export const metadata: Metadata = { title: "Terms and conditions" };
export const instant = true;

export default function TermsPage() {
  return (
    <InfoPage
      title="Terms and conditions"
      intro="Draft terms. To be reviewed by a Nigerian lawyer before ChopNow takes real orders."
    >
      <h2>1. About these terms</h2>
      <p>
        These terms apply when you use ChopNow to browse restaurants, place orders or work with us as a restaurant or
        rider.
      </p>
      <h2>2. Orders</h2>
      <ul>
        <li>Each order comes from one restaurant. Prices, fees and totals are shown before you place an order.</li>
        <li>An order is confirmed once payment is verified, or when you choose cash on delivery where available.</li>
        <li>
          Restaurants may decline an order, for example if an item is sold out. Online payments for declined orders are
          refunded.
        </li>
      </ul>
      <h2>3. Payments</h2>
      <p>Online payments are processed by Paystack. ChopNow does not store your card details.</p>
      <h2>4. Cancellations and refunds</h2>
      <p>You can cancel an order until the restaurant confirms it. Refunds go back to the original payment method.</p>
      <h2>5. Accounts</h2>
      <p>Keep your login details safe. We may suspend accounts that are used for fraud or abuse.</p>
      <h2>6. Contact</h2>
      <p>Questions about these terms can be sent through the Contact page.</p>
    </InfoPage>
  );
}
