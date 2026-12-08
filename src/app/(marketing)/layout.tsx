import { Suspense } from "react";
import { BottomNav, BottomNavStatic } from "@/components/layout/bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { AnnouncementBar } from "@/features/platform/announcement-bar";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Suspense fallback={null}>
        <AnnouncementBar />
      </Suspense>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      {/* room for the floating bottom navigation on phones */}
      <div className="mt-auto [&_footer]:pb-24 md:[&_footer]:pb-0">
        <SiteFooter />
      </div>
      <Suspense fallback={<BottomNavStatic />}>
        <BottomNav />
      </Suspense>
    </>
  );
}
