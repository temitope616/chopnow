import type { Metadata } from "next";
import { InfoPage } from "@/components/layout/info-page";

export const metadata: Metadata = { title: "Privacy policy" };
export const instant = true;

export default function PrivacyPage() {
  return (
    <InfoPage
      title="Privacy policy"
      intro="Draft policy. To be reviewed for compliance with the Nigeria Data Protection Act 2023 before launch."
    >
      <h2>What we collect</h2>
      <ul>
        <li>Account details: your name, email address and phone number.</li>
        <li>Delivery addresses you save.</li>
        <li>Orders you place and their payment status. Card details are handled by Paystack, not stored by ChopNow.</li>
        <li>Your chosen delivery area, stored in a cookie to show delivery fees.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>
          To prepare and deliver your orders: restaurants and your assigned rider see what they need for your order.
        </li>
        <li>To send order updates and account emails, such as email verification and password resets.</li>
        <li>To keep ChopNow secure and prevent fraud.</li>
      </ul>
      <h2>What we don&apos;t do</h2>
      <p>We don&apos;t sell your personal information.</p>
      <h2>Your choices</h2>
      <p>
        You can update your details in your account, or contact us to ask for a copy of your data or to delete your
        account.
      </p>
    </InfoPage>
  );
}
