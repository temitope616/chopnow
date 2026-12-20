import { desc, eq } from "drizzle-orm";
import { BadgeCheck, Clock, ShieldAlert } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { db, schema } from "@/db";
import { VerificationForm } from "@/features/vendor/components/verification-form";
import { vendorPage } from "@/features/vendor/server/page";

export const metadata = { title: "Verification" };

export default async function VendorVerificationPage() {
  const ctx = await vendorPage();
  const r = ctx.restaurant;
  const [latest] = await db
    .select({ status: schema.vendorVerifications.status, reviewNote: schema.vendorVerifications.reviewNote })
    .from(schema.vendorVerifications)
    .where(eq(schema.vendorVerifications.restaurantId, r.id))
    .orderBy(desc(schema.vendorVerifications.createdAt))
    .limit(1);

  return (
    <div className="max-w-2xl">
      <DashboardPageHeader
        title="Verification"
        description="To keep customers safe, every restaurant owner verifies their identity before posting meals."
      />
      {r.isDemo ? (
        <p className="rounded-xl border bg-card p-5 text-sm">
          This is a demo restaurant, so no verification is needed.
        </p>
      ) : r.kycStatus === "verified" ? (
        <p className="flex items-center gap-3 rounded-xl border border-success/30 bg-success-soft p-5 text-sm">
          <BadgeCheck className="size-6 text-success" aria-hidden="true" />
          You&apos;re verified. You can add meals, change prices and run deals.
        </p>
      ) : r.kycStatus === "pending" ? (
        <p className="flex items-center gap-3 rounded-xl border bg-card p-5 text-sm">
          <Clock className="size-6 text-warning" aria-hidden="true" />
          Thanks! ChopNow is reviewing your details. This usually takes less than a day. We&apos;ll notify you here and
          by email.
        </p>
      ) : ctx.memberRole !== "owner" ? (
        <p className="rounded-xl border bg-card p-5 text-sm">
          The restaurant owner needs to complete verification. Ask them to sign in and open this page.
        </p>
      ) : (
        <div className="space-y-4">
          {r.kycStatus === "rejected" && (
            <p className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-danger-soft p-4 text-sm">
              <ShieldAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
              <span>
                Your last verification wasn&apos;t approved.
                {latest?.reviewNote && <> Reason: {latest.reviewNote}.</>} Please try again below.
              </span>
            </p>
          )}
          <VerificationForm />
        </div>
      )}
    </div>
  );
}
