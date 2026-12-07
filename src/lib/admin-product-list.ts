import { Prisma } from "@prisma/client";

/**
 * Finding one frame in the catalogue.
 *
 * The whole filter lives in the URL rather than in component state, so a
 * search can be bookmarked, sent over WhatsApp to whoever is at the counter,
 * and survives the page reload that follows every save.
 */

export const ADMIN_PAGE_SIZE = 60;

export type AdminProductFilters = {
  q: string;
  category: string;
  brand: string;
  status: string;
  /** "in" | "out" | "low" */
  stock: string;
  /** "has" | "none" */
  images: string;
  /** A value of the Gender attribute, matched exactly. */
  audience: string;
  sort: string;
  page: number;
};

export const ADMIN_SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
  { value: "price-desc", label: "Price high to low" },
  { value: "price-asc", label: "Price low to high" },
  { value: "shop", label: "Shop order" },
] as const;

export const ADMIN_STOCK_OPTIONS = [
  { value: "in", label: "In stock" },
  { value: "low", label: "Running low (5 or fewer)" },
  { value: "out", label: "Sold out" },
] as const;

export const ADMIN_STATUSES = ["DRAFT", "ACTIVE", "ARCHIVED"] as const;
export type AdminStatus = (typeof ADMIN_STATUSES)[number];

export const ADMIN_IMAGE_OPTIONS = [
  { value: "has", label: "Has photos" },
  { value: "none", label: "No photos yet" },
] as const;

/** The one place that reads the query string, so the bar and the table agree. */
export function parseAdminFilters(
  params: Record<string, string | string[] | undefined>
): AdminProductFilters {
  const one = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  };
  const page = Number(one("page"));
  return {
    q: one("q"),
    category: one("category"),
    brand: one("brand"),
    status: one("status"),
    stock: one("stock"),
    images: one("images"),
    audience: one("audience"),
    sort: one("sort") || "newest",
    page: Number.isFinite(page) && page > 1 ? Math.floor(page) : 1,
  };
}

/** Whether anything is narrowing the list — what the Clear button hangs on. */
export function isAdminFiltered(f: AdminProductFilters): boolean {
  return Boolean(
    f.q || f.category || f.brand || f.status || f.stock || f.images || f.audience
  );
}

export function adminProductWhere(f: AdminProductFilters): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [];

  // One box, every way a shop refers to a frame: by model, by the code on the
  // arm, by colour, or by house. MySQL's collation is case-insensitive, so
  // "rayban" finds Ray-Ban without any help here.
  if (f.q) {
    and.push({
      OR: [
        { name: { contains: f.q } },
        { brand: { name: { contains: f.q } } },
        { variants: { some: { sku: { contains: f.q } } } },
        { variants: { some: { colorName: { contains: f.q } } } },
        { variants: { some: { colorCode: { contains: f.q } } } },
      ],
    });
  }

  if (f.category) and.push({ category: { slug: f.category } });
  if (f.brand) and.push({ brand: { slug: f.brand } });
  // Narrowed from the URL's free-form string to the three the column holds,
  // so a hand-edited query string can't reach the database as a status.
  if (ADMIN_STATUSES.includes(f.status as AdminStatus)) {
    and.push({ status: f.status as AdminStatus });
  }
  if (f.audience) and.push({ gender: f.audience });

  if (f.images === "has") and.push({ images: { some: {} } });
  if (f.images === "none") and.push({ images: { none: {} } });

  // Stock is held per colourway, so these ask about the colourways. A frame
  // with no colourways at all counts as sold out — there is nothing to sell.
  if (f.stock === "in") and.push({ variants: { some: { stock: { gt: 0 } } } });
  if (f.stock === "out") and.push({ variants: { every: { stock: { lte: 0 } } } });
  if (f.stock === "low") {
    and.push({
      variants: { some: { stock: { gt: 0, lte: 5 } } },
      NOT: { variants: { some: { stock: { gt: 5 } } } },
    });
  }

  return and.length ? { AND: and } : {};
}

export function adminProductOrderBy(
  f: AdminProductFilters
): Prisma.ProductOrderByWithRelationInput[] {
  switch (f.sort) {
    case "oldest":
      return [{ createdAt: "asc" }];
    case "name":
      return [{ name: "asc" }];
    case "name-desc":
      return [{ name: "desc" }];
    case "price-desc":
      return [{ price: "desc" }];
    case "price-asc":
      return [{ price: "asc" }];
    case "shop":
      return [{ sortOrder: "asc" }, { createdAt: "desc" }];
    default:
      return [{ createdAt: "desc" }];
  }
}
