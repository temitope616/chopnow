import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { ScrollText } from "lucide-react";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db, schema } from "@/db";
import {
  ListFilters,
  PAGE_SIZE,
  Pagination,
  TableCard,
  formatDate,
  pageFromParams,
  str,
} from "@/features/admin/components/list-tools";
import { requireAdmin } from "@/lib/dal";

export const metadata = { title: "Audit log" };

const { adminAuditLogs } = schema;

const ENTITY_TYPES = [
  "restaurant",
  "food_item",
  "menu_section",
  "food_category",
  "user",
  "order",
  "rider",
  "payment",
  "promo_code",
  "support_ticket",
  "platform_settings",
  "delivery_zone",
  "delivery_rates",
  "city",
];

export default async function AuditLogPage({ searchParams }: PageProps<"/admin/audit-log">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = str(sp.q);
  const entity = str(sp.entity);
  const page = pageFromParams(sp.page);

  const where: SQL[] = [];
  if (q) where.push(or(ilike(adminAuditLogs.summary, `%${q}%`), ilike(adminAuditLogs.actorEmail, `%${q}%`))!);
  if (entity && ENTITY_TYPES.includes(entity)) where.push(eq(adminAuditLogs.entityType, entity));

  const rows = await db
    .select()
    .from(adminAuditLogs)
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(adminAuditLogs.createdAt))
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);

  return (
    <>
      <DashboardPageHeader
        title="Audit log"
        description="Every change made in this dashboard: who, what and when. Entries can't be edited or deleted."
      />
      <ListFilters
        q={q}
        placeholder="Search summary or admin email"
        filters={[
          {
            name: "entity",
            value: entity,
            allLabel: "Everything",
            options: ENTITY_TYPES.map((t) => ({ value: t, label: t.replace(/_/g, " ") })),
          },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState icon={ScrollText} title="Nothing logged yet" />
      ) : (
        <TableCard>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Admin</TableHead>
                <TableHead>What happened</TableHead>
                <TableHead>Type</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.slice(0, PAGE_SIZE).map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="whitespace-nowrap">{formatDate(r.createdAt, true)}</TableCell>
                  <TableCell>{r.actorEmail ?? "—"}</TableCell>
                  <TableCell>{r.summary ?? r.action}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{r.entityType.replace(/_/g, " ")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      )}
      <Pagination page={page} hasNext={rows.length > PAGE_SIZE} params={{ q, entity }} basePath="/admin/audit-log" />
    </>
  );
}
