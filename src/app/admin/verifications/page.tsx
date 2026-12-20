import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { ShieldCheck } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusPill } from "@/components/shared/status-badge";
import { db, schema } from "@/db";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { formatDate } from "@/features/admin/components/list-tools";
import { requireAdmin } from "@/lib/dal";
import { approveVerification, rejectVerification } from "./actions";

export const metadata = { title: "Vendor verifications" };

const { vendorVerifications: v, restaurants, user } = schema;

const tone = { pending: "warning", verified: "success", rejected: "danger", unverified: "neutral" } as const;

/** 0803… → 234803… for a wa.me link. */
const waNumber = (phone: string) => phone.replace(/\D/g, "").replace(/^0/, "234");

export default async function VerificationsPage() {
  await requireAdmin();
  const rows = await db
    .select({
      id: v.id,
      whatsapp: v.whatsapp,
      idType: v.idType,
      idNumber: v.idNumber,
      hasIdImage: sql<boolean>`${v.idImage} is not null`,
      status: v.status,
      reviewNote: v.reviewNote,
      createdAt: v.createdAt,
      reviewedAt: v.reviewedAt,
      restaurantId: restaurants.id,
      restaurantName: restaurants.name,
      restaurantArea: restaurants.area,
      ownerName: user.name,
      ownerEmail: user.email,
    })
    .from(v)
    .innerJoin(restaurants, eq(restaurants.id, v.restaurantId))
    .innerJoin(user, eq(user.id, v.userId))
    .orderBy(sql`case when ${v.status} = 'pending' then 0 else 1 end`, desc(v.createdAt))
    .limit(60);
  const waiting = rows.filter((r) => r.status === "pending").length;

  return (
    <>
      <DashboardPageHeader
        title="Vendor verifications"
        description={`Restaurant owners send a live selfie, WhatsApp number and ID before they can post meals. ${waiting} waiting for review.`}
      />
      {rows.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No verifications yet"
          description="When a restaurant owner sends their details, they appear here."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((r) => (
            <article key={r.id} className="rounded-xl border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-sans text-base font-semibold tracking-normal">
                    <Link href={`/admin/restaurants/${r.restaurantId}`} className="hover:underline">
                      {r.restaurantName}
                    </Link>
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {r.restaurantArea} · sent {formatDate(r.createdAt, true)}
                  </p>
                </div>
                <StatusPill tone={tone[r.status]}>{r.status}</StatusPill>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <a href={`/api/admin/kyc/${r.id}/selfie`} target="_blank" rel="noreferrer" className="block">
                  {/* eslint-disable-next-line @next/next/no-img-element -- private, admin-only image */}
                  <img
                    src={`/api/admin/kyc/${r.id}/selfie`}
                    alt={`Selfie of ${r.ownerName}`}
                    className="aspect-square w-full rounded-lg border object-cover"
                  />
                  <span className="mt-1 block text-xs text-muted-foreground">Live selfie</span>
                </a>
                {r.hasIdImage ? (
                  <a href={`/api/admin/kyc/${r.id}/id`} target="_blank" rel="noreferrer" className="block">
                    {/* eslint-disable-next-line @next/next/no-img-element -- private, admin-only image */}
                    <img
                      src={`/api/admin/kyc/${r.id}/id`}
                      alt={`ID of ${r.ownerName}`}
                      className="aspect-square w-full rounded-lg border bg-muted object-contain"
                    />
                    <span className="mt-1 block text-xs text-muted-foreground">ID photo (tap to enlarge)</span>
                  </a>
                ) : (
                  <p className="grid place-items-center rounded-lg border text-xs text-muted-foreground">No ID photo</p>
                )}
              </div>

              <dl className="mt-4 grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1.5 text-sm">
                <dt className="text-muted-foreground">Owner</dt>
                <dd>
                  {r.ownerName} <span className="text-muted-foreground">· {r.ownerEmail}</span>
                </dd>
                <dt className="text-muted-foreground">WhatsApp</dt>
                <dd>
                  <a
                    href={`https://wa.me/${waNumber(r.whatsapp)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-primary hover:underline"
                  >
                    {r.whatsapp}
                  </a>
                </dd>
                <dt className="text-muted-foreground">{r.idType}</dt>
                <dd className="font-mono">{r.idNumber}</dd>
                {r.reviewNote && (
                  <>
                    <dt className="text-muted-foreground">Note</dt>
                    <dd>{r.reviewNote}</dd>
                  </>
                )}
              </dl>

              {r.status === "pending" && (
                <div className="mt-4 flex gap-2">
                  <ConfirmAction
                    action={approveVerification}
                    fields={{ id: r.id }}
                    label="Approve"
                    variant="default"
                    title={`Approve ${r.restaurantName}?`}
                    description="Check the selfie matches the ID photo and the details look right. The owner can then post meals, and a restaurant waiting for review goes live."
                    confirmLabel="Approve"
                  />
                  <ConfirmAction
                    action={rejectVerification}
                    fields={{ id: r.id }}
                    label="Reject"
                    title="Reject this verification?"
                    description="The owner sees your reason and can send their details again."
                    reason={{ label: "Reason (shown to the owner)", required: true }}
                    confirmLabel="Reject"
                    destructive
                  />
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
