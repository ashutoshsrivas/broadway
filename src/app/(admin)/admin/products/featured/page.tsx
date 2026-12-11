import Link from "next/link";
import { db } from "@/lib/db";
import { FeaturedOrder, type FeaturedRow } from "@/components/admin/FeaturedOrder";

export const dynamic = "force-dynamic";

export const metadata = { title: "Featured order" };

export default async function FeaturedOrderPage() {
  const products = await db.product.findMany({
    where: { isFeatured: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      brand: { select: { name: true } },
      images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
    },
  });

  const rows: FeaturedRow[] = products.map((p) => ({
    id: p.id,
    name: p.name,
    brandName: p.brand?.name ?? null,
    imageUrl: p.images[0]?.url ?? null,
  }));

  return (
    <div className="max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-3xl">Featured order</h1>
        <Link href="/admin/products" className="label link-rule text-ink-soft">
          ← All products
        </Link>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        The order the frames you have marked as Featured are shown in. Move one up and it moves
        up for shoppers straight away.
      </p>

      <div className="mt-8">
        <FeaturedOrder initial={rows} />
      </div>
    </div>
  );
}
