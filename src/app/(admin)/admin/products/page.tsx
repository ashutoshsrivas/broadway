import Link from "next/link";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { DeleteProductButton } from "@/components/admin/DeleteProductButton";
import { ProductFilterBar } from "@/components/admin/ProductFilterBar";
import { ProductQuickEdit } from "@/components/admin/ProductQuickEdit";
import { DuplicateProductButton } from "@/components/admin/DuplicateProductButton";
import {
  ADMIN_PAGE_SIZE,
  adminProductOrderBy,
  adminProductWhere,
  isAdminFiltered,
  parseAdminFilters,
} from "@/lib/admin-product-list";

/**
 * The page numbers to draw, with nulls where a run was skipped.
 *
 * Seven slots at most, and always the same seven, so the row does not change
 * width as you page through it -- buttons that move while you are reaching
 * for them are how you end up on page twelve.
 */
function pageNumbers(current: number, total: number): (number | null)[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const out: (number | null)[] = [1];
  let from = Math.max(2, current - 1);
  let to = Math.min(total - 1, current + 1);

  // Near either end there is no gap to show, so spend those slots on numbers.
  if (current <= 3) to = 4;
  if (current >= total - 2) from = total - 3;

  if (from > 2) out.push(null);
  for (let n = from; n <= to; n++) out.push(n);
  if (to < total - 1) out.push(null);
  out.push(total);
  return out;
}

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseAdminFilters(await searchParams);
  const where = adminProductWhere(filters);
  const filtered = isAdminFiltered(filters);

  // Two hundred-odd frames is more than one page should carry, and a search
  // that still renders the whole catalogue underneath it has not helped.
  const [products, matching, total, categories, brands, audiences] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: adminProductOrderBy(filters),
      skip: (filters.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      include: {
        brand: { select: { name: true } },
        category: { select: { name: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
        variants: { select: { stock: true } },
      },
    }),
    filtered ? db.product.count({ where }) : db.product.count(),
    db.product.count(),
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { name: true, slug: true } }),
    db.brand.findMany({ orderBy: { name: "asc" }, select: { name: true, slug: true } }),
    // The audiences the catalogue actually uses. A fixed list would hide the
    // ones that got typed in by hand.
    db.product.groupBy({ by: ["gender"], orderBy: { gender: "asc" } }),
  ]);

  const pages = Math.max(1, Math.ceil(matching / ADMIN_PAGE_SIZE));
  const firstRow = (filters.page - 1) * ADMIN_PAGE_SIZE;

  /** This page's filter, carried onto a page link. */
  const pageHref = (page: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({
      q: filters.q,
      category: filters.category,
      brand: filters.brand,
      status: filters.status,
      stock: filters.stock,
      images: filters.images,
      audience: filters.audience,
      sort: filters.sort === "newest" ? "" : filters.sort,
      page: page > 1 ? String(page) : "",
    })) {
      if (value) params.set(key, value);
    }
    const query = params.toString();
    return query ? `/admin/products?${query}` : "/admin/products";
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label text-brass">Catalogue</p>
          <h1 className="display mt-3 text-4xl">Products</h1>
          <p className="label mt-3 text-ink-muted">
            {filtered ? `${matching} of ${total} total` : `${total} total`}
          </p>
        </div>
        <Link href="/admin/products/featured" className="label link-rule mr-5 text-ink-soft">
          Featured order
        </Link>
        <Link href="/admin/products/new" className="btn-ink label flex items-center gap-2 px-7 py-3.5">
          <Plus className="h-4 w-4" strokeWidth={2} />
          New Product
        </Link>
      </div>

      <hr className="rule-deco mt-6 mb-8" />

      {total > 0 && (
        <div className="mb-6">
          <ProductFilterBar
            filters={filters}
            categories={categories.map((c) => ({ value: c.slug, label: c.name }))}
            brands={brands.map((b) => ({ value: b.slug, label: b.name }))}
            audiences={audiences.map((a) => ({ value: a.gender, label: a.gender }))}
            shown={matching}
            total={total}
          />
        </div>
      )}

      {products.length === 0 && filtered ? (
        <div className="border border-line bg-paper-raised px-6 py-20 text-center">
          <p className="display text-2xl">Nothing matches</p>
          <p className="mt-2.5 text-sm text-ink-muted">
            No frame in the catalogue answers to that. Try fewer filters, or{" "}
            <Link href="/admin/products" className="text-brass hover:underline">
              start again
            </Link>
            .
          </p>
        </div>
      ) : products.length === 0 ? (
        <div className="border border-line bg-paper-raised px-6 py-20 text-center">
          <p className="display text-2xl">No products yet</p>
          <p className="mt-2.5 text-sm text-ink-muted">
            Add your first frame, or run <code className="text-brass">npm run db:seed</code>.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-line bg-paper-raised">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-line">
                <th className="label px-5 py-3.5 text-right text-ink-muted">#</th>
                <th className="label px-5 py-3.5 text-left text-ink-muted">Product</th>
                <th className="label px-5 py-3.5 text-left text-ink-muted">Category</th>
                <th className="label px-5 py-3.5 text-right text-ink-muted">Price</th>
                <th className="label px-5 py-3.5 text-right text-ink-muted">Stock</th>
                <th className="label px-5 py-3.5 text-left text-ink-muted">Status</th>
                <th className="label px-5 py-3.5 text-right text-ink-muted">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.map((product, i) => {
                const stock = product.variants.reduce((sum, v) => sum + v.stock, 0);
                return (
                  <tr key={product.id}>
                    {/* A plain running number, so the shop can say "row 14"
                        on the phone. It follows the list's order rather than
                        being stored, because it is a position, not an id. */}
                    <td className="label px-5 py-3.5 text-right tabular-nums text-ink-muted">
                      {firstRow + i + 1}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3.5">
                        <div className="h-12 w-14 shrink-0 overflow-hidden bg-paper-sunk">
                          {product.images[0] && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={product.images[0].url}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="label text-ink-muted">{product.brand?.name ?? "—"}</p>
                          <Link
                            href={`/admin/products/${product.id}`}
                            className="mt-1 block truncate font-display text-base hover:text-brass"
                          >
                            {product.name}
                          </Link>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-ink-soft">{product.category.name}</td>

                    <ProductQuickEdit
                      id={product.id}
                      price={product.price}
                      mrp={product.mrp}
                      stock={stock}
                      status={product.status}
                      variantCount={product.variants.length}
                    />
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-4">
                        <Link
                          href={`/admin/products/${product.id}`}
                          className="label text-ink-muted hover:text-ink"
                        >
                          Edit
                        </Link>
                        <DuplicateProductButton id={product.id} name={product.name} />
                        <DeleteProductButton id={product.id} name={product.name} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav className="mt-6 flex items-center justify-between gap-4" aria-label="Pages">
          <p className="label text-ink-muted">
            Showing {firstRow + 1}–{Math.min(firstRow + products.length, matching)} of {matching}
          </p>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {filters.page > 1 && (
              <Link href={pageHref(filters.page - 1)} className="label border border-line px-4 py-2.5 hover:border-brass hover:text-brass">
                Previous
              </Link>
            )}

            {/* Numbered pages, so page nine is one click rather than eight.
                Only a window of them is drawn: two hundred frames is twenty
                pages today and a row of twenty numbers is not a navigation
                aid, it is wallpaper. First and last are always there, the
                current page keeps a neighbour either side, and the gap
                between shows as an ellipsis. */}
            {pageNumbers(filters.page, pages).map((n, i) =>
              n === null ? (
                <span key={`gap-${i}`} className="label px-1 text-ink-muted" aria-hidden="true">
                  &hellip;
                </span>
              ) : n === filters.page ? (
                <span
                  key={n}
                  aria-current="page"
                  className="label border border-brass bg-brass px-4 py-2.5 text-ink"
                >
                  {n}
                </span>
              ) : (
                <Link
                  key={n}
                  href={pageHref(n)}
                  aria-label={`Page ${n}`}
                  className="label border border-line px-4 py-2.5 hover:border-brass hover:text-brass"
                >
                  {n}
                </Link>
              ),
            )}

            {filters.page < pages && (
              <Link href={pageHref(filters.page + 1)} className="label border border-line px-4 py-2.5 hover:border-brass hover:text-brass">
                Next
              </Link>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
