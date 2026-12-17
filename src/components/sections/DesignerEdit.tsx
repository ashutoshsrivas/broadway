import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { SectionHeading } from "@/components/sections/SectionHeading";
import { EditSpot } from "@/components/edit/EditSpot";
import { SETTING_KEYS } from "@/lib/settings";
import { prefersLightInk } from "@/lib/brand-theme";
import { T } from "@/components/edit/T";

export type EditHouse = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  accentHex: string | null;
  surfaceHex: string | null;
  products: {
    id: string;
    name: string;
    slug: string;
    images: { url: string; alt: string | null }[];
  }[];
};

export const DESIGNER_EDIT_EYEBROW = "Designer Houses";
export const DESIGNER_EDIT_HEADING = "The Designer Edit";

/** Three frames is what fits a card without the thumbnails turning to stamps. */
const FRAMES_PER_HOUSE = 3;

/**
 * The designer edit — a house's mark on the house's own colour, with a few of
 * its frames directly beneath it.
 *
 * It sits under For Him / For Her and answers a question the rest of the
 * homepage does not: which designers does this shop actually carry? The brand
 * strip further down is photographs and the logo row is marks alone; neither
 * shows a single frame. Here the mark and the stock are in the same card, so
 * the name and the thing it is attached to arrive together.
 *
 * Which houses appear is a tick against each brand in the admin, never a list
 * in this file. The shop changes who it is pushing far more often than anyone
 * changes this page.
 */
export function DesignerEdit({
  houses,
  eyebrow,
  heading,
}: {
  houses: EditHouse[];
  eyebrow?: string | null;
  heading?: string | null;
}) {
  // Nothing ticked is not an error — it is the section switched off.
  if (houses.length === 0) return null;

  return (
    <section className="border-b border-line bg-paper-raised">
      <div className="mx-auto max-w-[1500px] px-5 py-16 lg:px-10 lg:py-24">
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

        {/* Two up on a phone, like every other grid on the site — the shop has
            said before that it would rather see a short grid than hide stock
            behind a swipe gesture. */}
        <ul className="mt-10 grid grid-cols-2 gap-4 lg:mt-14 lg:grid-cols-3 lg:gap-6">
          {houses.map((house) => (
            <HouseCard key={house.id} house={house} />
          ))}
        </ul>
      </div>
    </section>
  );
}

function HouseCard({ house }: { house: EditHouse }) {
  // The mark goes on the house's signature colour, falling back to its page
  // colour and then to the shop's ink. Whether the mark is knocked out to
  // white is worked out from that colour rather than stored, so a house whose
  // colour is a pale tan does not get a white logo on it.
  const fill = house.accentHex?.trim() || house.surfaceHex?.trim() || null;
  const onDark = prefersLightInk(fill);
  const frames = house.products.slice(0, FRAMES_PER_HOUSE);

  return (
    <li className="group flex flex-col border border-line bg-paper">
      <Link
        href={`/brands/${house.slug}`}
        aria-label={house.name}
        className="block"
        style={{ backgroundColor: fill ?? "#2A1F17" }}
      >
        <span className="flex h-16 items-center justify-center px-5 lg:h-24">
          {house.logoUrl ? (
            <BrandLogo
              src={house.logoUrl}
              name={house.name}
              invert={onDark}
              className="h-6 w-[72%] lg:h-9"
            />
          ) : (
            <span
              className={`label truncate text-center ${onDark ? "text-paper" : "text-ink"}`}
            >
              {house.name}
            </span>
          )}
        </span>
      </Link>

      {frames.length > 0 ? (
        // A fixed band rather than a ratio on each thumbnail: a house with one
        // frame to its name would otherwise get one picture as wide as the
        // card and three times as tall as its neighbours', and the grid would
        // come out ragged. The height is the same for one frame or three, and
        // object-cover takes the crop.
        <ul className="flex h-32 border-t border-line lg:h-52">
          {frames.map((frame, i) => (
            <li
              key={frame.id}
              className={`min-w-0 flex-1 border-l border-line first:border-l-0 ${
                // The third is a squeeze at half a phone's width.
                i >= 2 ? "hidden sm:block" : ""
              }`}
            >
              <Link href={`/product/${frame.slug}`} className="block h-full">
                {frame.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={frame.images[0].url}
                    alt={frame.images[0].alt ?? frame.name}
                    loading="lazy"
                    className="h-full w-full bg-paper-sunk object-cover transition-transform duration-700 ease-out hover:scale-105"
                  />
                ) : (
                  <span className="label flex h-full items-center justify-center bg-paper-sunk px-2 text-center text-[0.5rem] text-ink-muted">
                    <T k="sections.designeredit.no-photo">No photo</T>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        // A house the shop has chosen to show but has nothing listed for. It
        // keeps its card — being on this band is the shop's decision, not the
        // stock's — and says plainly where the frames are.
        <p className="label flex h-32 items-center justify-center border-t border-line px-4 text-center text-[0.5rem] leading-relaxed text-ink-muted lg:h-52">
          <T k="sections.designeredit.in-store-ask-us">In store — ask us</T>
        </p>
      )}

      {/* "Shop the house" rather than the name again: the mark above already
          says whose card this is, and a house without a logo would otherwise
          have its name printed twice in one card. */}
      <Link
        href={`/shop?brand=${house.slug}`}
        aria-label={`Shop ${house.name}`}
        className="mt-auto flex items-center justify-between gap-2 border-t border-line px-3 py-3 lg:px-4"
      >
        <span className="label truncate text-[0.55rem] lg:text-[0.6rem]">
          <T k="sections.designeredit.shop-the-house">Shop the house</T>
        </span>
        <ArrowUpRight
          className="h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          strokeWidth={1.5}
        />
      </Link>
    </li>
  );
}
