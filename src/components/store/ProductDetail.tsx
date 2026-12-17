"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import toast from "react-hot-toast";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Check, MessageCircle } from "lucide-react";
import { useCartStore } from "@/lib/store";
import { formatPrice, discountPct, titleCase } from "@/lib/utils";
import { productEnquiryLink } from "@/lib/whatsapp";
import { isEnquiryOnly } from "@/lib/product-status";
import { imagesForVariant } from "@/lib/variant-images";
import { Collapsible } from "@/components/store/Collapsible";
import type { ProductBlock } from "@/lib/product-copy";
import { T } from "@/components/edit/T";
import { sentenceCase } from "@/lib/sentence-case";

/**
 * What the page says about prescription lenses, now that the shopper is no
 * longer asked to choose.
 *
 * The choice used to be a pair of radio buttons, which made it look like a
 * decision that changed the order — it never did: nothing was priced from it
 * and an optician took the prescription by phone afterwards either way. A
 * sentence and a way to get in touch says the same thing without asking for
 * an answer the shop does not act on.
 */
const PRESCRIPTION_NOTE =
  "Need prescription lenses in this frame? Contact us — an optician will take your prescription and quote the lenses.";

type Variant = {
  id: string;
  colorName: string;
  colorCode: string | null;
  colorHex: string | null;
  priceOverride: number | null;
  stock: number;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  mrp: number;
  price: number;
  gender: string;
  shape: string | null;
  material: string | null;
  size: string | null;
  countryOfOrigin: string | null;
  frameType: string | null;
  lensType: string | null;
  isLimitedEdition: boolean;
  isBoExclusive: boolean;
  isPreviewOnly?: boolean | null;
  category: { name: string; gstPercent?: number | null; isBoExclusive?: boolean | null };
  brand: { name: string; slug?: string; description?: string | null; isStoreExclusive?: boolean | null } | null;
  images: { url: string; alt: string | null; variantId?: string | null }[];
  variants: Variant[];
};

/** A subscribe that never fires. The value it guards cannot change. */
const NEVER_CHANGES = () => () => {};

export function ProductDetail({
  product,
  whatsappNumber,
  blocks,
  assistHeading,
  assistNote,
  prescriptionNote,
  initialVariantId,
  pageUrl,
}: {
  product: Product;
  whatsappNumber?: string | null;
  /** Authenticity, warranty, shipping, after-sales — written in the admin. */
  blocks: ProductBlock[];
  assistHeading?: string | null;
  assistNote?: string | null;
  /** The prescription line, written in the admin. Falls back to the default. */
  prescriptionNote?: string | null;
  /** The colourway to open on, from ?variant= on the link that got here. */
  initialVariantId?: string | null;
  /** This page's own address, so an enquiry can carry it. */
  pageUrl?: string | null;
}) {
  // Shown but not sold here — set on this frame or on its whole house. The
  // page is the full page, price included; what goes is the bag and the
  // checkout, and an enquiry stands in their place.
  const enquiryOnly = isEnquiryOnly(product);
  // Open on the colourway the shopper arrived for — a tile in the shop grid
  // links here with ?variant= when colourways are listed separately — and
  // otherwise on the first one that can actually be bought, so the default
  // view isn't a sold-out one.
  const [variant, setVariant] = useState<Variant>(
    (initialVariantId && product.variants.find((v) => v.id === initialVariantId)) ||
      product.variants.find((v) => v.stock > 0) ||
      product.variants[0]
  );
  const [quantity, setQuantity] = useState(1);

  // The address to put in a WhatsApp enquiry. The server hands down the
  // canonical one; once hydrated the browser's own is preferred, because it
  // is right even when the site is reached by a name the server does not
  // know it answers to. Falls back to nothing rather than to a guess — a
  // half-built URL in the message is worse than no URL.
  // Read as external state rather than stored in one: the origin is a fact
  // about the browser, it never changes while the page is open — hence the
  // no-op subscribe — and the server snapshot is the canonical URL, so the
  // markup matches on both sides and there is no hydration mismatch.
  const base = useSyncExternalStore(
    NEVER_CHANGES,
    () => window.location.origin,
    () => pageUrl ?? ""
  );
  const enquiry = productEnquiryLink(
    {
      name: product.name,
      brandName: product.brand?.name,
      colour: variant?.colorName,
      url: base ? `${base.replace(/\/+$/, "")}/product/${product.slug}` : null,
    },
    whatsappNumber
  );
  const [activeImage, setActiveImage] = useState(0);
  // The photos of the colourway on show. Picking a swatch sends activeImage
  // back to 0 (see the swatch buttons), but a stale index is still clamped
  // here rather than left to render a blank square.
  const gallery = imagesForVariant(product.images, variant?.id);
  const shown = gallery[activeImage] ?? gallery[0];
  // The phone bar appears once the real buy row has scrolled past. Driven by
  // an observer rather than a scroll handler so it costs nothing while the
  // button is on screen, which is most of the time.
  const buyRowRef = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);

  useEffect(() => {
    const node = buyRowRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Only once the real button has gone *up* past the top of the screen.
        // "Not on screen" alone would show the bar before the shopper has
        // even reached the button, repeating the price they can already see.
        setShowBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { rootMargin: "-72px 0px 0px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const addItem = useCartStore((s) => s.addItem);
  const setCartOpen = useCartStore((s) => s.setIsOpen);

  const price = variant?.priceOverride ?? product.price;
  // A saving is an offer, and this page is not making one on a frame the
  // checkout will not take. The price itself still shows.
  const save = enquiryOnly ? 0 : discountPct(product.mrp, price);
  const inStock = (variant?.stock ?? 0) > 0;

  // The houses write their copy in capitals for their own lookbooks and it
  // arrives in the catalogue that way. Their own names are handed in so they
  // keep their capital when the shouting is taken out of the rest.
  const properNouns = [product.brand?.name, product.name].filter(Boolean) as string[];
  const prose = (text: string) => sentenceCase(text, properNouns);

  const specs = [
    ["Frame shape", product.shape],
    ["Rim", product.frameType && titleCase(product.frameType)],
    ["Material", product.material],
    ["Size", product.size],
    ["Lens", product.lensType],
    ["Best for", product.gender],
    ["Colour", variant?.colorName],
    ["Colour code", variant?.colorCode],
    // Where it was made. Our own stock code once sat here, and meant
    // nothing to a shopper; the house's colour code, just above, is the one
    // they actually quote back to us.
    ["Made in", product.countryOfOrigin],
  ].filter(([, value]) => Boolean(value)) as [string, string][];

  const handleAdd = () => {
    if (!variant || !inStock) return;
    addItem(
      {
        variantId: variant.id,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        brand: product.brand?.name ?? null,
        colorName: variant.colorName,
        price,
        mrp: product.mrp,
        imageUrl: gallery[0]?.url ?? null,
        stock: variant.stock,
      },
      quantity
    );
    toast.success("Added to your bag");
    setCartOpen(true);
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
      {/* ── Gallery ── */}
      <div className="lg:sticky lg:top-[124px] lg:self-start">
        <div className="relative aspect-[4/5] overflow-hidden bg-paper-sunk">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={shown.url}
              alt={shown.alt ?? `${product.name}${variant ? ` — ${variant.colorName}` : ""}`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <span className="label text-ink-muted"><T k="store.productdetail.broadway-opticians">Broadway Opticians</T></span>
            </div>
          )}

          {save > 0 && (
            <span className="label absolute left-4 top-4 bg-clay px-3 py-2 text-paper">
              <T k="store.productdetail.save">Save</T> {save}%
            </span>
          )}
        </div>

        {gallery.length > 1 && (
          <ul className="mt-3 grid grid-cols-5 gap-3">
            {gallery.map((image, i) => (
              <li key={image.url}>
                <button
                  onClick={() => setActiveImage(i)}
                  aria-label={`View image ${i + 1} of ${gallery.length}`}
                  aria-current={image === shown}
                  className={`block aspect-square w-full overflow-hidden border bg-paper-sunk transition-colors ${
                    image === shown ? "border-brass" : "border-transparent hover:border-line"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.url} alt="" className="h-full w-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ── Purchase column ── */}
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="label text-brass">{product.brand?.name ?? "Broadway"}</p>
          {(product.isBoExclusive || product.category.isBoExclusive) && (
            <span className="label border border-brass bg-brass/15 px-2.5 py-1 text-[0.6rem] text-brass">
              <T k="store.productdetail.bo-exclusive">◆ BO Exclusive</T>
            </span>
          )}
          {product.isLimitedEdition && (
            <span className="label border border-brass px-2.5 py-1 text-[0.6rem] text-brass">
              <T k="store.productdetail.limited-edition">◆ Limited Edition</T>
            </span>
          )}
          {/* In ink rather than brass: the two chips beside it are flattery,
              and this one is a fact the shopper needs before they read the
              price under it. */}
          {enquiryOnly && (
            <span className="label border border-ink px-2.5 py-1 text-[0.6rem] text-ink">
              <T k="store.productdetail.preview-only">Preview Only</T>
            </span>
          )}
        </div>
        <h1 className="display mt-3 text-[clamp(1.9rem,4.5vw,3rem)]">{product.name}</h1>
        <p className="label mt-3 text-ink-muted">{product.category.name}</p>

        {/* The price is the price, whether or not this page will sell it.
            Hiding it was costing the shop the shoppers it most wanted to
            hear from: the ones who would have called about a frame but will
            not call to find out what it costs. */}
        <div className="mt-6 flex items-baseline gap-3">
          <span className={`font-display text-3xl ${save > 0 ? "text-clay" : ""}`}>
            {formatPrice(price)}
          </span>
          {save > 0 && (
            <span className="text-base text-ink-muted line-through">
              {formatPrice(product.mrp)}
            </span>
          )}
        </div>
        <p className="mt-1.5 text-xs text-ink-muted">
          {product.category.gstPercent
            ? `MRP inclusive of ${product.category.gstPercent}% GST`
            : "Inclusive of all taxes"}
        </p>

        {enquiryOnly && (
          <p className="mt-4 max-w-sm border-l-2 border-brass/50 pl-4 text-sm leading-relaxed text-ink-soft">
            <T k="store.productdetail.subject-to-availability-note">
              This piece is subject to availability — kindly contact us to know
              more, and we&rsquo;ll confirm what we have and put one aside for you
              to try.
            </T>
          </p>
        )}

        <hr className="rule-deco my-8" />

        {/* Colour picker */}
        {product.variants.length > 0 && (
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <p className="label"><T k="store.productdetail.colour">Colour</T></p>
              <p className="text-right text-sm text-ink-soft">
                {variant?.colorName}
                {variant?.colorCode && (
                  <span className="label ml-2.5 text-[0.6rem] text-ink-muted">
                    {variant.colorCode}
                  </span>
                )}
              </p>
            </div>

            <ul className="mt-4 flex flex-wrap gap-2.5">
              {product.variants.map((option) => {
                const selected = option.id === variant?.id;
                const soldOut = option.stock === 0;
                // The colourway's own hero photograph. A shopper choosing
                // between two blacks learns far more from the frame than from
                // a dot: the finish, the temple, where the light catches.
                const thumb = imagesForVariant(product.images, option.id)[0];
                return (
                  <li key={option.id}>
                    <button
                      onClick={() => {
                        setVariant(option);
                        setQuantity(1);
                        // This colourway has its own photographs, and the
                        // index into the old list means nothing in the new one.
                        setActiveImage(0);
                      }}
                      title={soldOut ? `${option.colorName} — sold out` : option.colorName}
                      aria-label={soldOut ? `${option.colorName} — sold out` : option.colorName}
                      aria-pressed={selected}
                      className={`relative flex h-14 w-14 items-center justify-center overflow-hidden border transition-colors ${
                        selected ? "border-ink" : "border-line hover:border-ink-muted"
                      }`}
                    >
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumb.url}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        // No photograph tagged to this colourway yet, so the
                        // dot stands in. It is the old swatch, kept for the
                        // case it was always really for.
                        <span
                          className="h-7 w-7 rounded-full border border-line/60"
                          style={{ backgroundColor: option.colorHex ?? "#DED4C2" }}
                        />
                      )}
                      {selected && (
                        // A scrim under the tick: mix-blend-difference reads
                        // well on a flat colour and badly on a photograph,
                        // which is now what is usually underneath it.
                        <span className="absolute inset-0 flex items-center justify-center bg-ink/45">
                          <Check className="h-4 w-4 text-paper" strokeWidth={3} />
                        </span>
                      )}
                      {soldOut && (
                        <span className="absolute inset-0 flex items-center justify-center bg-paper/70 text-[9px] leading-none text-ink-muted">
                          ✕
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div ref={buyRowRef}>
        {enquiryOnly ? (
          <a
            href={enquiry}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ink label mt-8 flex w-full items-center justify-center gap-2.5 py-4"
          >
            <T k="store.productdetail.enquire-on-whatsapp">Enquire on WhatsApp</T>
          </a>
        ) : (
        <div className="mt-8 flex flex-wrap items-stretch gap-3">
          <div className="flex items-center border border-line">
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="px-4 py-4 text-ink-soft transition-colors hover:text-brass"
              aria-label="Decrease quantity"
            >
              <Minus className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
            <span className="w-10 text-center text-sm tabular-nums">{quantity}</span>
            <button
              onClick={() => setQuantity((q) => Math.min(variant?.stock ?? 1, q + 1))}
              disabled={quantity >= (variant?.stock ?? 0)}
              className="px-4 py-4 text-ink-soft transition-colors hover:text-brass disabled:opacity-30"
              aria-label="Increase quantity"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </div>

          <button
            onClick={handleAdd}
            disabled={!inStock}
            className="btn-ink label flex flex-1 items-center justify-center gap-2.5 px-8 py-4"
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.5} />
            {inStock ? "Add to Bag" : "Sold Out"}
          </button>
        </div>
        )}
        </div>

        {/* The help box, now after the buy row.
            It used to sit above it, on the reasoning that the shop would
            rather talk to someone unsure about a ₹30,000 frame than lose them
            to a silent page. The shop has since asked for the opposite order:
            the thing the page is for goes first, and the offer of help comes
            after it.

            Assistance and the prescription note are one box rather than two.
            They were saying the same thing twice — ask us — and carrying two
            near-identical pairs of links to do it. */}
        <div className="mt-8 border border-line bg-paper-raised p-5">
          <p className="label">{assistHeading?.trim() || "Need assistance?"}</p>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            {assistNote?.trim() ||
              "An optician can tell you how this frame sits, what lenses suit it and whether we have it in another colour."}
          </p>

          {/* The glazing note keeps its brass rule, so it still reads as its
              own point inside the box rather than as a second paragraph. It
              used to be hidden on a preview-only frame, on the grounds that
              there was no price to glaze against; there is one now, and what
              a lens costs in it is exactly what someone enquiring wants to
              know. */}
          <p className="mt-4 border-l-2 border-brass/50 pl-4 text-sm leading-relaxed text-ink-soft">
            {prescriptionNote?.trim() || PRESCRIPTION_NOTE}
          </p>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <a
              href={enquiry}
              target="_blank"
              rel="noopener noreferrer"
              className="label flex items-center gap-2 border border-forest bg-forest px-5 py-3 text-paper transition-opacity hover:opacity-85"
            >
              <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.5} />
              <T k="store.productdetail.chat-with-us">Chat with us</T>
            </a>
            <Link
              href="/contact"
              className="label border border-ink bg-ink px-5 py-3 text-paper transition-opacity hover:opacity-85"
            >
              <T k="store.productdetail.get-in-touch">Get in touch</T>
            </Link>
          </div>
        </div>

        {/* 4 — Everything else, folded away. Specifications open, because
            that is the one block a shopper came for. */}
        <div className="mt-10 border-t border-line">
          {(specs.length > 0 || product.description) && (
            <Collapsible title="Product Specifications" defaultOpen>
              {/* The description lives at the head of the specs rather than
                  in a row of its own, so the accordion is the six the shop
                  asked for and not seven. */}
              {product.description && (
                <p className="mb-6 whitespace-pre-line text-[0.95rem] leading-relaxed text-ink-soft">
                  {prose(product.description)}
                </p>
              )}
              <dl className="grid gap-x-8 sm:grid-cols-2">
                {specs.map(([term, value]) => (
                  <div
                    key={term}
                    className="flex justify-between gap-4 border-b border-line/60 py-2.5 text-sm"
                  >
                    <dt className="text-ink-muted">{term}</dt>
                    <dd className="text-right">{value}</dd>
                  </div>
                ))}
              </dl>
            </Collapsible>
          )}

          {product.brand?.description && (
            <Collapsible title="About Brand">
              <p className="whitespace-pre-line text-[0.95rem] leading-relaxed text-ink-soft">
                {prose(product.brand.description)}
              </p>
              {product.brand.slug && (
                <Link
                  href={`/brands/${product.brand.slug}`}
                  className="label link-rule mt-4 inline-block text-ink-soft"
                >
                  <T k="store.productdetail.visit">Visit</T> {product.brand.name} →
                </Link>
              )}
            </Collapsible>
          )}

          {blocks.map((block) => (
            <Collapsible key={block.title} title={block.title}>
              <p className="whitespace-pre-line text-[0.95rem] leading-relaxed text-ink-soft">
                {block.body}
              </p>
            </Collapsible>
          ))}
        </div>
      </div>

      {/* The phone bar: name, price and the one button, kept in reach however
          far down the page the shopper has read. Hidden from `lg`, where the
          buy column is sticky already. */}
      {showBar && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 backdrop-blur-sm lg:hidden">
          <div className="flex items-center gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-display">{product.name}</p>
              <p className="mt-0.5 text-xs">
                <span className={save > 0 ? "text-clay" : "text-ink-soft"}>
                  {formatPrice(price)}
                </span>
                {save > 0 && (
                  <span className="ml-2 text-ink-muted line-through">
                    {formatPrice(product.mrp)}
                  </span>
                )}
                {enquiryOnly && (
                  <span className="ml-2 text-brass">
                    <T k="store.productdetail.subject-to-availability">Subject to availability</T>
                  </span>
                )}
              </p>
            </div>

            {enquiryOnly ? (
              <a
                href={enquiry}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ink label shrink-0 px-6 py-3.5"
              >
                <T k="store.productdetail.enquire">Enquire</T>
              </a>
            ) : (
              <button
                onClick={handleAdd}
                disabled={!inStock}
                className="btn-ink label shrink-0 px-6 py-3.5"
              >
                {inStock ? "Add to Bag" : "Sold Out"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
