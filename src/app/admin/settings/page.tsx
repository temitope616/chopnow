import { asc, eq } from "drizzle-orm";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { StatusPill } from "@/components/shared/status-badge";
import { db, schema } from "@/db";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { requireAdmin } from "@/lib/dal";
import { deleteZone, setCityActive } from "./actions";
import { AddCityForm, PlatformSettingsForm, RatesForm, ZoneForm } from "./settings-forms";

export const metadata = { title: "Settings" };

const { platformSettings, cities, deliveryZones, deliveryRates } = schema;

function Card({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-5">
      <h2 className="font-sans text-base font-semibold tracking-normal">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default async function SettingsPage() {
  await requireAdmin();
  const [settingsRow, cityRows, zones, rateRows] = await Promise.all([
    db.query.platformSettings.findFirst({ where: eq(platformSettings.id, 1) }),
    db.select().from(cities).orderBy(asc(cities.name)),
    db.select().from(deliveryZones).orderBy(asc(deliveryZones.name)),
    db.select().from(deliveryRates),
  ]);
  const settings = settingsRow ?? (await db.insert(platformSettings).values({ id: 1 }).returning())[0];
  const rates = Object.fromEntries(rateRows.map((r) => [`${r.fromZoneId}:${r.toZoneId}`, r.feeKobo]));

  return (
    <div className="max-w-5xl space-y-6">
      <DashboardPageHeader
        title="Platform settings"
        description="Fees, commission, payments and service areas. Changes apply to new orders."
      />

      <Card title="Business and fees">
        <PlatformSettingsForm settings={settings} />
      </Card>

      <Card title="Cities" description="ChopNow can run in several cities. Each city has its own delivery zones.">
        <ul className="mb-4 divide-y rounded-lg border">
          {cityRows.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="text-sm">
                {c.name}, {c.state}
              </span>
              <div className="flex items-center gap-2">
                <StatusPill tone={c.isActive ? "success" : "neutral"}>{c.isActive ? "Live" : "Paused"}</StatusPill>
                <ConfirmAction
                  action={setCityActive}
                  fields={{ id: c.id, active: String(!c.isActive) }}
                  label={c.isActive ? "Pause" : "Go live"}
                  variant="ghost"
                  title={c.isActive ? `Pause ${c.name}?` : `Open ${c.name}?`}
                  description={
                    c.isActive
                      ? "Restaurants in this city are hidden from customers."
                      : "Restaurants in this city become visible."
                  }
                />
              </div>
            </li>
          ))}
        </ul>
        <AddCityForm />
      </Card>

      {cityRows.map((city) => {
        const cityZones = zones.filter((z) => z.cityId === city.id);
        return (
          <Card
            key={city.id}
            title={`${city.name}: delivery zones and fees`}
            description="Group nearby areas into zones. The fee depends on the restaurant's zone and the customer's zone."
          >
            <div className="space-y-3">
              {cityZones.map((zone) => (
                <div key={zone.id} className="rounded-lg border p-3">
                  <ZoneForm zone={zone} />
                  <div className="mt-2 flex justify-end">
                    <ConfirmAction
                      action={deleteZone}
                      fields={{ id: zone.id }}
                      label="Delete zone"
                      variant="ghost"
                      title={`Delete ${zone.name}?`}
                      description="Its delivery fees are removed too. Zones that restaurants use can't be deleted."
                      confirmLabel="Delete"
                      destructive
                    />
                  </div>
                </div>
              ))}
              <div className="rounded-lg border border-dashed p-3">
                <ZoneForm cityId={city.id} />
              </div>
            </div>
            {cityZones.length > 0 && (
              <div className="mt-6">
                <h3 className="mb-2 font-sans text-sm font-semibold tracking-normal">Delivery fees (₦)</h3>
                <RatesForm zones={cityZones} rates={rates} />
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
