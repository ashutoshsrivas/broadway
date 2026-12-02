import { db } from "@/lib/db";
import { productCardSelect, type ProductCardData } from "@/lib/catalog";
import { listableWhere } from "@/lib/product-status";

/**
 * The frames this browser has looked at, kept in a first-party cookie.
 *
 * A cookie rather than an account, because the shopper who most needs this
 * has not signed in — they are three frames deep and trying to find the one
 * from two pages ago. It travels with the request, so the strip is rendered
 * on the server with the rest of the page and never arrives as a flash of
 * empty space after hydration.
 *
 * Ids, not slugs: fixed width, so the cookie's size is known rather than
 * dependent on how long the shop names its products. Twelve of them is about
 * 320 bytes, which is small enough to ride on every request without thought.
 *
 * Nothing here is private in the sense that matters — it is the shopper's own
 * browsing, on their own device, readable only by this site — so the cookie
 * is deliberately not HttpOnly: the browser writes it itself, which saves a
 * round trip to a route handler on every product view.
 */
export const RECENTLY_VIEWED_COOKIE = "bw_recent";

/** How many frames the strip remembers. */
export const RECENTLY_VIEWED_MAX = 12;

/** A month. Long enough to be useful, short enough not to feel like a record. */
export const RECENTLY_VIEWED_DAYS = 30;

/**
 * Ids out of a raw cookie value.
 *
 * Anything that is not plainly an id is dropped rather than trusted: the
 * cookie is writable by the browser, so its contents are input. The cap is
 * applied here too, so a hand-edited cookie cannot turn one page render into
 * a thousand-row query.
 */
export function parseRecentlyViewed(raw: string | undefined): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];

  for (const part of raw.split(",")) {
    const id = part.trim();
    // Prisma cuids are alphanumeric. A length bound keeps a long junk value
    // from being passed to the database at all.
    if (!id || id.length > 40 || !/^[a-zA-Z0-9_-]+$/.test(id)) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= RECENTLY_VIEWED_MAX) break;
  }

  return out;
}

/**
 * The products behind those ids, in the order they were viewed.
 *
 * `in` comes back in the database's order, so the rows are put back into the
 * cookie's order here — most recently seen first, which is the only order
 * this strip can sensibly be in.
 *
 * Draft, archived and long-sold-out frames are filtered by the same rule the
 * shop uses, so something that has been taken down does not come back through
 * a stale cookie.
 */
export async function recentlyViewedProducts(
  ids: string[],
  excludeId?: string
): Promise<ProductCardData[]> {
  const wanted = ids.filter((id) => id !== excludeId);
  if (wanted.length === 0) return [];

  const rows = await db.product.findMany({
    where: { id: { in: wanted }, status: "ACTIVE", ...listableWhere() },
    select: productCardSelect,
  });

  const byId = new Map(rows.map((r) => [r.id, r]));
  return wanted.map((id) => byId.get(id)).filter((p): p is ProductCardData => Boolean(p));
}
