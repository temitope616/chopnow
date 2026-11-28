import { asc } from "drizzle-orm";
import { DashboardPageHeader } from "@/components/layout/dashboard-shell";
import { db, schema } from "@/db";
import { ConfirmAction } from "@/features/admin/components/confirm-action";
import { requireAdmin } from "@/lib/dal";
import { deleteCategory } from "./actions";
import { CategoryRowForm, NewCategoryForm } from "./category-forms";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireAdmin();
  const categories = await db.select().from(schema.foodCategories).orderBy(asc(schema.foodCategories.sortOrder));

  return (
    <div className="max-w-5xl">
      <DashboardPageHeader
        title="Food categories"
        description="The categories customers browse on the homepage and Explore page."
      />
      <section className="mb-6 rounded-xl border bg-card p-4">
        <h2 className="mb-3 font-sans text-sm font-semibold tracking-normal">Add a category</h2>
        <NewCategoryForm nextOrder={categories.length} />
      </section>
      <ul className="space-y-3">
        {categories.map((c) => (
          <li key={c.id} className="rounded-xl border bg-card p-4">
            <CategoryRowForm category={c} />
            <div className="mt-2 flex justify-end">
              <ConfirmAction
                action={deleteCategory}
                fields={{ id: c.id }}
                label="Delete"
                variant="ghost"
                title={`Delete "${c.name}"?`}
                description="Meals in this category stay on their menus but lose this category."
                confirmLabel="Delete"
                destructive
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
