/**
 * Brand and navigation config. Anything business-editable (fees, commission,
 * support contacts shown on receipts) moves to `platform_settings` in Phase 3.
 */
export const siteConfig = {
  name: "ChopNow",
  tagline: "Your cravings. Your Nigerian favourites. Delivered.",
  description:
    "Order jollof, amala, suya and more from restaurants around you in Lagos. Pay securely and track your order to your door.",
  launchCity: "Lagos",
  // Used for the copyright line. Kept static: Cache Components disallows
  // `new Date()` during prerender, and a build-time year is good enough.
  copyrightYear: 2026,
} as const;

export type NavItem = { label: string; href: string };

export const mainNav: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Explore food", href: "/explore" },
  { label: "Restaurants", href: "/restaurants" },
  { label: "Offers", href: "/offers" },
];

export const footerNav: { title: string; items: NavItem[] }[] = [
  {
    title: "ChopNow",
    items: [
      { label: "About us", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Customer support", href: "/support" },
    ],
  },
  {
    title: "Partners",
    items: [
      { label: "Partner with us", href: "/partner" },
      { label: "Ride with ChopNow", href: "/ride" },
    ],
  },
  {
    title: "Legal",
    items: [
      { label: "Terms and conditions", href: "/terms" },
      { label: "Privacy policy", href: "/privacy" },
      { label: "Photo credits", href: "/credits" },
    ],
  },
];

/**
 * Social profiles. Leave `href` empty until the accounts exist: the footer
 * only renders links that are set, so nothing points at a dead profile.
 */
export const socialLinks: { label: "Instagram" | "X" | "TikTok"; href: string }[] = [
  { label: "Instagram", href: "" },
  { label: "X", href: "" },
  { label: "TikTok", href: "" },
];
