import Link from "next/link";
import { formatPrice, discountPct } from "@/lib/utils";
import { isExclusive } from "@/lib/exclusive";
import { isNew, isSoldOut, isEnquiryOnly } from "@/lib/product-status";
import { imagesForVariant } from "@/lib/variant-images";
import type { ProductCardData } from "@/lib/catalog";
import { T } from "@/components/edit/T";

/**
 * The catalogue tile.
 *
 * Reads top-down the way a shopper scans eyewear: image, house, model, price.
 * The second product image (when there is one) cross-fades in on hover — for
 * frames that is almost always the angled shot, which is the view that sells.
 */
export function ProductCard({
  product,
  priority = false,
  newDays,
  variant = null,
}: {
  product: ProductCardData;
  priority?: boolean;
  /** How long a frame wears the New badge. Set in the admin panel; the
      constant in product-status is only the fallback. */
  newDays?: number;
  /** When the shop lists colourways separately, the one this tile stands for.
      The tile then prices, names and links itself from the colourway rather
      than from the frame. */
  variant?: ProductCardData["variants"][number] | null;
}) {
  // Shown but not sold here — the price stands, the bag does not.
  const enquiryOnly = isEnquiryOnly(product);
  const price = variant?.priceOverride ?? product.price;
  // No saving is quoted against a piece that cannot be put in a bag. The
  // price is a fact about the frame; a discount is an offer, and an offer on
  // something the checkout will not take is a promise the tile cannot keep.
  const save = enquiryOnly ? 0 : discountPct(product.mrp, price);
  const exclusive = isExclusive(product);
  // "Preview only" takes the New badge's place rather than stacking with it.
  // Both are the same kind of claim about a frame's standing, and the one
  // that changes what a shopper can do outranks the one about its age.
  const fresh = !enquiryOnly && isNew(product, newDays);
  // A colourway tile is sold out when *that* colour is, which is a different
  // question from whether the frame has been withdrawn. Fall back to the
  // frame's own state when the tile is the frame.
  const soldOut = variant ? variant.stock <= 0 : isSoldOut(product);
  // A colourway tile shows that colourway's own photographs. Before photos
  // could be tagged, a Gunmetal tile showed whatever the frame's first photo
  // happened to be — usually the gold one.
  const [primary, secondary] = imagesForVariant(product.images, variant?.id);
  // Swatches are a way of saying "this comes in others". On a colourway tile
  // there are no others to point at — it *is* one of them.
  const colours = variant ? [] : product.variants.filter((v) => v.colorHex).slice(0, 4);

  // The frame's page, opened on this colourway.
  const href = variant
    ? `/product/${product.slug}?variant=${encodeURIComponent(variant.id)}`
    : `/product/${product.slug}`;

  return (
    <article className="group">
      <Link href={href} className="block">
        <div className="relative aspect-[4/5] overflow-hidden bg-paper-sunk">
          {primary ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={primary.url}
                alt={primary.alt ?? product.name}
                loading={priority ? "eager" : "lazy"}
                className={`h-full w-full object-cover transition-all duration-700 ${
                  secondary ? "group-hover:opacity-0" : "group-hover:scale-[1.04]"
                }`}
              />
              {secondary && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={secondary.url}
                  alt=""
                  loading="lazy"
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full scale-[1.04] object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <div className="flex h-full items-center justify-center">
              <span className="label text-ink-muted"><T k="store.productcard.broadway">Broadway</T></span>
            </div>
          )}

          {/* Badges — kept few, so the image stays the hero. */}
          <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
            {exclusive && (
              <span className="label bg-brass px-2.5 py-1.5 text-ink"><T k="store.productcard.bo-exclusive">BO Exclusive</T></span>
            )}
            {save > 0 && (
              <span className="label bg-clay px-2.5 py-1.5 text-paper"><T k="store.productcard.save">Save</T> {save}%</span>
            )}
            {enquiryOnly && (
              // Outlined rather than filled: the other badges are the shop
              // shouting, and this one is the shop explaining.
              <span className="label border border-ink bg-paper px-2.5 py-1.5 text-ink">
                <T k="store.productcard.preview-only">Preview Only</T>
              </span>
            )}
            {fresh && (
              <span className="label bg-ink px-2.5 py-1.5 text-paper"><T k="store.productcard.new">New</T></span>
            )}
            {/* A child's frame is worth saying on the tile: it is the one
                thing a parent is scanning for, and the photograph of a small
                frame looks much like the photograph of a large one. */}
            {product.isKids && (
              <span className="label bg-forest px-2.5 py-1.5 text-paper"><T k="store.productcard.kids">Kids</T></span>
            )}
          </div>

          {soldOut && (
            <div className="absolute inset-0 flex items-center justify-center bg-paper/70">
              <span className="label border border-ink bg-paper px-4 py-2"><T k="store.productcard.sold-out">Sold Out</T></span>
            </div>
          )}
        </div>
      </Link>

      <div className="pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="label truncate text-ink-muted">{product.brand?.name ?? "Broadway"}</p>
          {product.shape && (
            <p className="label shrink-0 text-[0.6rem] text-brass">{product.shape}</p>
          )}
        </div>

        <h3 className="mt-1.5">
          <Link
            href={href}
            className="font-display text-lg leading-snug transition-colors hover:text-brass"
          >
            {product.name}
          </Link>
        </h3>

        {/* The colourway line is a link to its own colourway, like the
            photograph and the name above it. It used to be plain text, so on
            a tile that is a colour, the colour was the one part of the tile
            that did nothing when you clicked it. */}
        {variant && (
          <p className="mt-1.5 text-xs text-ink-muted">
            <Link
              href={href}
              className="flex items-center gap-2 transition-colors hover:text-ink"
            >
              {variant.colorHex && (
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-line"
                  style={{ backgroundColor: variant.colorHex }}
                />
              )}
              <span className="truncate">{variant.colorName}</span>
            </Link>
          </p>
        )}

        {/* The price shows on every tile, a preview-only frame included. What
            changes for those is what comes after it: not a bag, but a line
            saying the frame is not promised and who to ask. */}
        <div className="mt-2 flex items-baseline gap-2.5">
          <span className={`text-sm font-medium ${save > 0 ? "text-clay" : ""}`}>
            {formatPrice(price)}
          </span>
          {save > 0 && (
            <span className="text-xs text-ink-muted line-through">{formatPrice(product.mrp)}</span>
          )}
        </div>

        {enquiryOnly && (
          <p className="label mt-1.5 text-[0.6rem] leading-relaxed text-brass">
            <T k="store.productcard.subject-to-availability-enquire">
              Subject to availability · Enquire
            </T>
          </p>
        )}

        {/* Each dot opens the frame on that colourway rather than on the
            default one. The swatches sit outside the tile's own link, so
            these are siblings of it and not links inside a link. They are
            small, so the tap target is padded out past the dot itself. */}
        {colours.length > 1 && (
          <ul className="mt-3 flex items-center gap-0.5" aria-label="Available colours">
            {colours.map((colour) => (
              <li key={colour.id}>
                <Link
                  href={`/product/${product.slug}?variant=${encodeURIComponent(colour.id)}`}
                  title={colour.colorName}
                  className="block p-1"
                >
                  <span
                    aria-hidden="true"
                    className="block h-2.5 w-2.5 rounded-full border border-line transition-transform hover:scale-125"
                    style={{ backgroundColor: colour.colorHex! }}
                  />
                  <span className="sr-only">{colour.colorName}</span>
                </Link>
              </li>
            ))}
            {product.variants.length > colours.length && (
              <li className="ml-0.5 text-[10px] text-ink-muted">
                +{product.variants.length - colours.length}
              </li>
            )}
          </ul>
        )}
      </div>
    </article>
  );
}
