import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { KIDS_FACET } from "@/lib/kids";
import { EXCLUSIVE_WHERE } from "@/lib/exclusive";
import { listableWhere } from "@/lib/product-status";

export const PAGE_SIZE = 24;

export type ShopFilters = {
  category?: string;
  brand?: string[];
  gender?: string[];
  shape?: string[];
  material?: string[];
  colour?: string[];
  size?: string[];
  /** Lens width in millimetres, as a range. Resolved to `size` before query. */
  sizeMin?: number;
  sizeMax?: number;
  frameType?: string[];
  minPrice?: number;
  maxPrice?: number;
  q?: string;
  exclusive?: boolean;
  sale?: boolean;
  sort?: string;
  page?: number;
  /** Set to shuffle the default order. Held for a visit so paging is stable. */
  shuffleSeed?: number;
};

/** Product shape every grid on the site renders from. */
export const productCardSelect = {
  id: true,
  name: true,
  slug: true,
  mrp: true,
  price: true,
  gender: true,
  shape: true,
  isNewArrival: true,
  isBoExclusive: true,
  isKids: true,
  isPreviewOnly: true,
  createdAt: true,
  soldOutAt: true,
  brand: { select: { name: true, slug: true, isStoreExclusive: true } },
  category: { select: { name: true, slug: true, isBoExclusive: true } },
  // Eight is the admin's own cap on photos per frame, so this is the whole
  // list. The tile needs more than the first two because a colourway tile
  // shows that colourway's photos, which may sit anywhere in the order.
  images: {
    orderBy: { sortOrder: "asc" },
    take: 8,
    select: { url: true, alt: true, variantId: true },
  },
  variants: {
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      stock: true,
      colorHex: true,
      colorName: true,
      priceOverride: true,
    },
  },
} satisfies Prisma.ProductSelect;

export type ProductCardData = Prisma.ProductGetPayload<{ select: typeof productCardSelect }>;

function orderBy(sort?: string): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "price-asc":
      return [{ price: "asc" }];
    case "price-desc":
      return [{ price: "desc" }];
    case "featured":
      // The shop's own running order, set on the Featured order screen.
      // Still offered, but no longer what an arriving shopper gets.
      //
      // Featured frames lead, and only then the order the shop put them in.
      // Without that first clause every frame the shop has NOT featured sorts
      // ahead of the ones it has: an unranked product keeps sortOrder 0, and 0
      // sorts before the 1, 2, 3… the ordering screen writes. The curated
      // frames would end up behind all 322 of the others -- the exact
      // opposite of what the screen appears to do.
      return [{ isFeatured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }];
    case "newest":
    default:
      // Newest first is the default: the shop wants the grid to lead with
      // what has just come in, rather than with a curated order that ages
      // quietly and leaves new stock buried on page four.
      return [{ createdAt: "desc" }];
  }
}

/** Build the `where` once so the grid and its result count can never disagree. */
function buildWhere(f: ShopFilters, forVariants = false): Prisma.ProductWhereInput {
  // Sold-out frames drop off the shop on their own once the grace period is
  // up, so every listing shares one definition of "listable".
  const where: Prisma.ProductWhereInput = { status: "ACTIVE", ...listableWhere() };

  if (f.category) where.category = { slug: f.category };
  const and: Prisma.ProductWhereInput[] = [];
  if (f.exclusive) and.push(EXCLUSIVE_WHERE);
  // "Save" means the selling price actually undercuts the printed MRP.
  if (f.sale) and.push({ price: { lt: db.product.fields.mrp } });
  if (f.brand?.length) where.brand = { slug: { in: f.brand } };
  // "Kids" arrives in the same list as Men and Women because that is how the
  // shop floor filter presents it, but it is a different column. Split out
  // and OR-ed, so picking Women and Kids together means "either", the way
  // picking Men and Women already did.
  if (f.gender?.length) {
    const wantsKids = f.gender.some((g) => g.toLowerCase() === KIDS_FACET.toLowerCase());
    const plainGenders = f.gender.filter((g) => g.toLowerCase() !== KIDS_FACET.toLowerCase());
    if (wantsKids && plainGenders.length) {
      and.push({
        OR: [{ isKids: true }, { gender: { in: [...plainGenders, KIDS_FACET] } }],
      });
    } else if (wantsKids) {
      and.push({ OR: [{ isKids: true }, { gender: KIDS_FACET }] });
    } else {
      where.gender = { in: plainGenders };
    }
  }
  if (and.length) where.AND = and;
  if (f.shape?.length) where.shape = { in: f.shape };
  if (f.material?.length) where.material = { in: f.material };
  // Colour lives on the colourway, not the product, so a colour filter asks
  // for products that have at least one variant in that colour. When the grid
  // is split by colourway the caller applies it to the colourway itself
  // instead — otherwise asking for Havana would return every colour of every
  // frame that happens to come in Havana.
  if (f.colour?.length && !forVariants) where.variants = { some: { colorName: { in: f.colour } } };
  if (f.size?.length) where.size = { in: f.size };
  if (f.frameType?.length) where.frameType = { in: f.frameType as never };

  if (f.minPrice != null || f.maxPrice != null) {
    where.price = {
      ...(f.minPrice != null ? { gte: f.minPrice } : {}),
      ...(f.maxPrice != null ? { lte: f.maxPrice } : {}),
    };
  }

  if (f.q) {
    // MySQL's default collation is case-insensitive, so `contains` is already
    // a case-insensitive match — Prisma's `mode: "insensitive"` is Postgres-only
    // and would throw here.
    where.OR = [
      { name: { contains: f.q } },
      { description: { contains: f.q } },
      { shape: { contains: f.q } },
      { material: { contains: f.q } },
      { brand: { name: { contains: f.q } } },
      { category: { name: { contains: f.q } } },
    ];
  }

  return where;
}

/**
 * A small deterministic shuffle.
 *
 * Seeded so that paging through a shuffled shop stays consistent for the
 * length of a visit — without a seed, page two would re-roll the order and
 * show frames the shopper already scrolled past on page one.
 */
function shuffled<T>(items: T[], seed: number): T[] {
  const out = [...items];
  let state = seed || 1;
  for (let i = out.length - 1; i > 0; i--) {
    // xorshift32: cheap, no dependency, and good enough to mix brands.
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    const j = Math.abs(state) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * A stand-in seed for the first page of a visit, before the session cookie
 * exists. Bucketed to fifteen minutes so the order does not change between
 * the grid and its own pagination links.
 *
 * In a function rather than inline in a page: reading the clock during
 * render is a purity violation, and the lint rule that catches it is right.
 */
export function fallbackShuffleSeed(): number {
  return Math.floor(Date.now() / 900_000);
}

export async function findProducts(f: ShopFilters) {
  const where = buildWhere(f);
  const page = Math.max(1, f.page ?? 1);

  // The shop asked for the grid to mix brands rather than run Acuvue first
  // every single time. That now belongs to the Featured order alone: the
  // default is newest first, and a grid that says newest first must be in
  // that order. Asking for "price, low to high" and getting something else
  // would be a bug, not a feature, and so would asking for newest.
  const shuffle = f.shuffleSeed != null && f.sort === "featured";

  if (shuffle) {
    // Ids only, so the whole matching set can be ordered before paging. A
    // catalogue this size is a few hundred rows; the alternative is MySQL's
    // RAND() and a hand-written copy of the filter clause.
    const ids = await db.product.findMany({
      where,
      orderBy: orderBy("featured"),
      select: { id: true, isFeatured: true },
    });

    // Shuffling is for the long tail, not for the frames the shop has put in
    // a deliberate order. Mixing those too would quietly undo the Featured
    // order screen: it would save an order the grid then ignored, which is
    // worse than not offering the screen at all. So the featured frames stay
    // exactly as they were arranged, at the front, and the rest are mixed
    // behind them -- which is what the shuffle was asked for in the first
    // place, so the grid does not open with the same brand every time.
    const picked = ids.filter((r) => r.isFeatured).map((r) => r.id);
    const rest = ids.filter((r) => !r.isFeatured).map((r) => r.id);
    const order = [...picked, ...shuffled(rest, f.shuffleSeed!)];
    const slice = order.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const rows = await db.product.findMany({
      where: { id: { in: slice } },
      select: productCardSelect,
    });

    // `in` comes back in the database's order, not ours.
    const byId = new Map(rows.map((r) => [r.id, r]));
    const products = slice.map((id) => byId.get(id)!).filter(Boolean);

    return {
      products,
      total: order.length,
      page,
      pageCount: Math.max(1, Math.ceil(order.length / PAGE_SIZE)),
    };
  }

  const [products, total] = await Promise.all([
    db.product.findMany({
      where,
      select: productCardSelect,
      orderBy: orderBy(f.sort),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.product.count({ where }),
  ]);

  return { products, total, page, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/**
 * Facets for the shop sidebar.
 *
 * The attribute lists are read from the vocabulary rather than hard-coded, so
 * a shape coined in Uploads becomes a filter the moment a product uses it.
 */
export async function shopFacets() {
  const [categories, brands, shapeRows, materialRows, sizeRows, genderRows, colourRows, kidsCount] =
    await Promise.all([
    db.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { name: true, slug: true, _count: { select: { products: true } } },
    }),
    db.brand.findMany({
      where: { products: { some: { status: "ACTIVE" } } },
      orderBy: { name: "asc" },
      select: { name: true, slug: true },
    }),
    // Shapes, materials, sizes and audiences come from the frames on the
    // shelf, the way colour always has. Reading them from the vocabulary
    // instead meant offering every word anyone had ever typed: the shape list
    // carried "O", "OV" and "Pantos", used by nothing, and the audience list
    // had a dozen brand names in it. A filter that returns an empty grid is
    // worse than one option fewer, so a value earns its place by being on a
    // frame a shopper can actually buy.
    db.product.groupBy({
      by: ["shape"],
      where: { status: "ACTIVE", ...listableWhere(), shape: { not: null } },
      _count: { _all: true },
    }),
    db.product.groupBy({
      by: ["material"],
      where: { status: "ACTIVE", ...listableWhere(), material: { not: null } },
      _count: { _all: true },
    }),
    db.product.groupBy({
      by: ["size"],
      where: { status: "ACTIVE", ...listableWhere(), size: { not: null } },
      _count: { _all: true },
    }),
    db.product.groupBy({
      by: ["gender"],
      where: { status: "ACTIVE", ...listableWhere() },
      _count: { _all: true },
    }),
    // Colour comes from the colourways on the shelf rather than the
    // vocabulary: a colour nobody stocks is a filter that returns nothing.
    db.productVariant.findMany({
      where: { product: { status: "ACTIVE" } },
      distinct: ["colorName"],
      orderBy: { colorName: "asc" },
      select: { colorName: true },
    }),
    db.product.count({ where: { status: "ACTIVE", ...listableWhere(), isKids: true } }),
  ]);

  // Commonest first, then alphabetical, so the list a shopper scans opens
  // with the shapes the shop actually sells a lot of.
  const used = <T extends { _count: { _all: number } }>(
    rows: T[],
    value: (row: T) => string | null
  ): string[] =>
    rows
      .map((row) => ({ label: (value(row) ?? "").trim(), n: row._count._all }))
      .filter((row) => row.label !== "")
      .sort((a, b) => b.n - a.n || a.label.localeCompare(b.label))
      .map((row) => row.label);

  return {
    categories,
    brands,
    // Kids is appended rather than grouped, because it comes from a boolean
    // and not from the gender column. Only shown once something carries it:
    // an option that returns nothing is worse than no option.
    genders: [
      ...used(genderRows, (r) => r.gender),
      ...(kidsCount > 0 ? [KIDS_FACET] : []),
    ],
    shapes: used(shapeRows, (r) => r.shape),
    materials: used(materialRows, (r) => r.material),
    sizes: used(sizeRows, (r) => r.size),
    colours: colourRows.map((c) => c.colorName).filter(Boolean),
  };
}

/**
 * One tile in the shop grid.
 *
 * Either a frame, or a single colourway of a frame when the shop is set to
 * list colourways separately. Both carry the same product, so every tile
 * renders from one component rather than two that have to be kept in step.
 */
export type ShopItem = {
  /** Unique per tile — the variant where there is one, else the product. */
  key: string;
  product: ProductCardData;
  /** The colourway this tile stands for, or null when the tile is the frame. */
  variant: ProductCardData["variants"][number] | null;
};

/** The frames, as tiles. */
export function asShopItems(products: ProductCardData[]): ShopItem[] {
  return products.map((product) => ({ key: product.id, product, variant: null }));
}

/**
 * The shop, one tile per colourway.
 *
 * Paginated over colourways rather than over frames and then expanded, which
 * is the part that is easy to get wrong: expanding a page of twenty-four
 * frames gives a page of however many colourways those frames happen to have,
 * so the count under the heading stops matching the grid and the last page
 * can come back empty. Counting and slicing the same rows the grid renders
 * means the two cannot disagree.
 *
 * Ordering follows the parent frame, so the colourways of one model stay
 * together instead of being scattered through the page. Sorting by price uses
 * the frame's price even where a colourway overrides it — the override exists
 * for the odd special finish, and ordering by it would need the sort pushed
 * into SQL for a difference almost nobody would see.
 */
export async function findProductVariants(f: ShopFilters) {
  const productWhere = buildWhere(f, true);
  const where: Prisma.ProductVariantWhereInput = { product: productWhere };
  if (f.colour?.length) where.colorName = { in: f.colour };

  const page = Math.max(1, f.page ?? 1);
  const select = {
    id: true,
    stock: true,
    colorHex: true,
    colorName: true,
    priceOverride: true,
    product: { select: productCardSelect },
  } satisfies Prisma.ProductVariantSelect;

  const order = (sort?: string): Prisma.ProductVariantOrderByWithRelationInput[] =>
    [...orderBy(sort).map((o) => ({ product: o })), { colorName: "asc" as const }];

  // Featured only — see the note in findProducts.
  const shuffle = f.shuffleSeed != null && f.sort === "featured";

  if (shuffle) {
    const ids = await db.productVariant.findMany({
      where,
      orderBy: order("featured"),
      select: { id: true, product: { select: { isFeatured: true } } },
    });

    // Featured colourways keep the order the shop arranged; see findProducts.
    const picked = ids.filter((r) => r.product.isFeatured).map((r) => r.id);
    const rest = ids.filter((r) => !r.product.isFeatured).map((r) => r.id);
    const shuffledIds = [...picked, ...shuffled(rest, f.shuffleSeed!)];
    const slice = shuffledIds.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const rows = await db.productVariant.findMany({ where: { id: { in: slice } }, select });
    const byId = new Map(rows.map((r) => [r.id, r]));

    return {
      items: slice
        .map((id) => byId.get(id))
        .filter(Boolean)
        .map((row) => toShopItem(row!)),
      total: shuffledIds.length,
      page,
      pageCount: Math.max(1, Math.ceil(shuffledIds.length / PAGE_SIZE)),
    };
  }

  const [rows, total] = await Promise.all([
    db.productVariant.findMany({
      where,
      select,
      orderBy: order(f.sort),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.productVariant.count({ where }),
  ]);

  return {
    items: rows.map(toShopItem),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

function toShopItem(row: {
  id: string;
  stock: number;
  colorHex: string | null;
  colorName: string;
  priceOverride: number | null;
  product: ProductCardData;
}): ShopItem {
  return {
    key: row.id,
    product: row.product,
    variant: {
      id: row.id,
      stock: row.stock,
      colorHex: row.colorHex,
      colorName: row.colorName,
      priceOverride: row.priceOverride,
    },
  };
}


/**
 * The lens widths the shop has frames in, as numbers.
 *
 * Size is stored as free text, because that is how it arrives from the houses:
 * "54", "54 (M)", "50mm - 22mm - 145mm". The number in front is the lens
 * width in millimetres and is the one a shopper means when they ask for a 52.
 * Anything with no leading number -- a plain "M" or "L" -- has no place on a
 * millimetre scale and is left out of the range rather than guessed at.
 */
export function sizeNumber(raw: string): number | null {
  const m = raw.trim().match(/^(\d{2,3})/);
  if (!m) return null;
  const n = Number(m[1]);
  // Lens widths live between roughly 38 and 70; anything outside is a temple
  // length or a typo and would stretch the slider to uselessness.
  return n >= 20 && n <= 90 ? n : null;
}

/** The sizes on the shelf whose lens width falls inside the range asked for. */
export async function sizesInRange(min?: number, max?: number): Promise<string[]> {
  if (min == null && max == null) return [];
  const rows = await db.product.findMany({
    where: { status: "ACTIVE", ...listableWhere(), size: { not: null } },
    distinct: ["size"],
    select: { size: true },
  });
  return rows
    .map((r) => r.size ?? "")
    .filter((size) => {
      const n = sizeNumber(size);
      if (n == null) return false;
      return (min == null || n >= min) && (max == null || n <= max);
    });
}
