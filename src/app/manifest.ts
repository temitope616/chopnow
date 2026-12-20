import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";

/** Lets people install ChopNow on their phone's home screen like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteConfig.name}: food delivery in ${siteConfig.launchCity}`,
    short_name: siteConfig.name,
    description: siteConfig.description,
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fbf7f0",
    theme_color: "#1f4d3a",
    categories: ["food", "shopping", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Explore food", url: "/explore", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "My orders", url: "/account/orders", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
