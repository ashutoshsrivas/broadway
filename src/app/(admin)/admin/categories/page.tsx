import { db } from "@/lib/db";
import { CategoryManager } from "@/components/admin/CategoryManager";

export default async function AdminCategoriesPage() {
  const categories = await db.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: true } } },
  });

  return (
    <>
      <p className="label text-brass">Catalogue</p>
      <h1 className="display mt-3 text-4xl">Categories</h1>
      <hr className="rule-deco mt-6 mb-8" />

      <CategoryManager
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          isActive: c.isActive,
          isBoExclusive: c.isBoExclusive,
          showOnHome: c.showOnHome,
          showInMenu: c.showInMenu,
          gstPercent: c.gstPercent,
          productCount: c._count.products,
        }))}
      />

    </>
  );
}
