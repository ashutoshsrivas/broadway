"use client";

import Link from "next/link";
import { useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { ProductCard } from "@/components/store/ProductCard";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { EditSpot } from "@/components/edit/EditSpot";
import { SETTING_KEYS } from "@/lib/settings";
import { prefersLightInk } from "@/lib/brand-theme";
import type { ProductCardData } from "@/lib/catalog";
import { T } from "@/components/edit/T";

export type EditHouse = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  accentHex: string | null;
  surfaceHex: string | null;
  products: ProductCardData[];
};

export const DESIGNER_EDIT_EYEBROW = "Designer Houses";
export const DESIGNER_EDIT_HEADING = "The Designer Edit";

/** The shop's own ink, for a house that has not been given a colour yet. */
const NO_COLOUR = "#2A1F17";

/**
 * The designer edit — the houses the shop is pushing, tabbed, each tab opening
 * on that house's frames.
 *
 * Deliberately the same furniture as "New on the rack": a row of houses by
 * their own marks, and the chosen house's stock in the catalogue tile every
 * other grid on the site uses. A shopper learns the control once.
 *
 * Three things are different on purpose, so the two bands are not mistaken for
 * each other half a screen apart:
 *
 *   - the chosen house's tab is filled with that house's own colour, where the
 *     arrivals deck keeps every tab on paper and marks the active one with a
 *     brass rule. The colour is the whole idea of this band — it is the only
 *     place on the homepage a designer gets its own ground;
 *   - the frames sit in a plain grid, not a carousel. Nothing moves, there are
 *     no arrows, and nothing is behind a swipe;
 *   - it stands on raised paper with the tiles on plain, the reverse of the
 *     deck above it.
 *
 * Which houses appear is a tick against each brand in the admin, never a list
 * in this file. The shop changes who it is pushing far more often than anyone
 * changes this page.
 */
export function DesignerEdit({
  houses,
  newDays,
  eyebrow,
  heading,
}: {
  houses: EditHouse[];
  /** How long a frame wears the New badge. From the admin panel. */
  newDays?: number;
  eyebrow?: string | null;
  heading?: string | null;
}) {
  const [active, setActive] = useState(0);

  // Nothing ticked is not an error — it is the section switched off.
  if (houses.length === 0) return null;

  const house = houses[Math.min(active, houses.length - 1)];
  if (!house) return null;

  return (
    <section className="border-b border-line bg-paper-raised">
      <div className="mx-auto max-w-[1500px] px-5 py-20 lg:px-10 lg:py-24">
        <EditSpot
          label="This heading"
          keys={[SETTING_KEYS.designerEditEyebrow, SETTING_KEYS.designerEditHeading]}
        >
          <SectionHeading
            eyebrow={eyebrow?.trim() || DESIGNER_EDIT_EYEBROW}
            title={heading?.trim() || DESIGNER_EDIT_HEADING}
            href="/shop-by-brand"
            hrefLabel="All brands"
          />
        </EditSpot>

        {/* ── The houses ──
            Shown by their own marks, as the arrivals deck shows them, because
            that is how a shopper recognises a designer; the name is the
            fallback for a house with no file uploaded, not the default.

            The chosen house's tab is painted in the house's colour. Whether
            its mark is knocked out to white is measured against that colour
            rather than stored, so a pale tan does not end up carrying a white
            logo. A house with no colour set falls back to the shop's ink,
            which reads as "chosen" just as clearly. */}
        {/* A phone scrolls the row sideways; a desktop divides the row between
            however many houses are ticked, and wraps only when they will not
            fit at a sensible width.

            Fixed-width tabs were the first attempt and nine of them missed a
            1440px row by 44 pixels, which left Tiffany sitting alone on a
            second line looking like a mistake. Sizing them off the row rather
            than off a number in this file means the band takes nine or twelve
            without anyone having to come back and re-measure it.

            min-w-0 is what keeps them equal. A flex item will not shrink
            below its own content by default, so "Roberto Cavalli" claimed
            more of the row than "Chloé" and the tabs came out ragged. The
            query caps the band at twelve houses, which at this width is
            still a comfortable tab. */}
        <div
          role="tablist"
          aria-label="Designer houses"
          className="no-scrollbar -mx-5 mt-9 flex gap-2.5 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0"
        >
          {houses.map((h, i) => {
            const chosen = i === active;
            const fill = h.accentHex?.trim() || h.surfaceHex?.trim() || NO_COLOUR;
            const onDark = prefersLightInk(fill);

            return (
              <button
                key={h.id}
                role="tab"
                aria-selected={chosen}
                // The mark carries no text, so the tab needs its own label.
                aria-label={h.name}
                onClick={(e) => {
                  setActive(i);
                  // On a phone the row is a sideways scroller, and the tab
                  // being tapped is often the half-visible one at the edge.
                  // Pull it fully into view so the chosen house is not the
                  // one you cannot see. "nearest" on both axes means a tab
                  // already on screen moves nothing, the page least of all.
                  e.currentTarget.scrollIntoView({
                    behavior: "smooth",
                    inline: "nearest",
                    block: "nearest",
                  });
                }}
                style={chosen ? { backgroundColor: fill, borderColor: fill } : undefined}
                className={`group flex h-[4.25rem] shrink-0 items-center justify-center border px-5 transition-colors lg:h-20 lg:min-w-0 lg:flex-1 lg:basis-24 lg:px-4 ${
                  chosen ? "" : "border-line bg-paper hover:border-ink-muted"
                }`}
              >
                {h.logoUrl ? (
                  <BrandLogo
                    src={h.logoUrl}
                    name={h.name}
                    invert={chosen && onDark}
                    className={`h-6 w-[7rem] transition-all lg:h-7 lg:w-full ${
                      chosen ? "opacity-100" : "opacity-45 grayscale group-hover:opacity-80 group-hover:grayscale-0"
                    }`}
                  />
                ) : (
                  // The same 7rem box the mark gets, so a house with no file
                  // uploaded does not come out as a narrower tab than the
                  // ones either side of it.
                  <span
                    className={`label w-[7rem] truncate text-center transition-colors lg:w-full ${
                      chosen
                        ? onDark
                          ? "text-paper"
                          : "text-ink"
                        : "text-ink-muted group-hover:text-ink-soft"
                    }`}
                  >
                    {h.name}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── The chosen house's frames ──
            Two up on a phone, four across on a desktop. A grid rather than a
            rail: the shop has said before that it would rather show a short
            grid than hide stock behind a gesture people miss. */}
        {house.products.length > 0 ? (
          <ul className="mt-10 grid grid-cols-2 gap-5 lg:mt-12 lg:grid-cols-4 lg:gap-7">
            {house.products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} newDays={newDays} />
              </li>
            ))}
          </ul>
        ) : (
          // A house the shop has chosen to show but has nothing listed for.
          // It keeps its tab — being on this band is the shop's decision, not
          // the stock's — and says plainly where the frames are.
          <p className="mt-10 border border-line bg-paper px-6 py-14 text-center text-[0.95rem] leading-relaxed text-ink-soft lg:mt-12">
            <T k="sections.designeredit.these-frames-are-in-the-shop-rather-than-on-the-site">
              These frames are in the shop rather than on the site — come in, or
              ask us what is on the shelf.
            </T>
          </p>
        )}

        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3">
          <Link href={`/shop?brand=${house.slug}`} className="label link-rule text-ink-soft">
            <T k="sections.designeredit.shop-all">Shop all</T> {house.name} →
          </Link>
          <Link href={`/brands/${house.slug}`} className="label text-ink-muted transition-colors hover:text-ink">
            <T k="sections.designeredit.about-the-house">About the house</T>
          </Link>
        </div>
      </div>
    </section>
  );
}
