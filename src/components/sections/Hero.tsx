import Link from "next/link";
import type { CopyReader } from "@/lib/page-copy";
import { EditSpot } from "@/components/edit/EditSpot";
import { T } from "@/components/edit/T";

const AUDIENCES = [
  { label: "Men", href: "/shop?gender=MEN" },
  { label: "Women", href: "/shop?gender=WOMEN" },
];

/**
 * Asymmetric hero: the headline holds the left two-thirds and the portrait
 * breaks the grid on the right, overlapped by a brass rule so the two columns
 * read as one composition rather than a split screen.
 */
export function Hero({ copy }: { copy: CopyReader }) {
  return (
    <section className="relative overflow-hidden bg-paper grain">
      <div className="mx-auto grid max-w-[1500px] items-center gap-10 px-5 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-10 lg:py-24">
        <div className="stagger relative z-10">
          <EditSpot
            label="The headline"
            keys={[
              "copy.home.hero.eyebrow",
              "copy.home.hero.headingTop",
              "copy.home.hero.headingEm",
              "copy.home.hero.body",
            ]}
          >
            <p className="label-lg text-brass">{copy("copy.home.hero.eyebrow")}</p>

            <h1 className="display mt-6 text-[clamp(2.75rem,7vw,5.25rem)]">
              {copy("copy.home.hero.headingTop")}
              <br />
              <T k="sections.hero.be">be</T> <em className="text-brass">{copy("copy.home.hero.headingEm")}</em>
            </h1>

            <p className="mt-7 max-w-md text-[0.95rem] leading-relaxed text-ink-soft">
              {copy("copy.home.hero.body")}
            </p>
          </EditSpot>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/shop" className="btn-ink label px-10 py-4">
              <T k="sections.hero.shop-all-frames">Shop All Frames</T>
            </Link>
            <Link href="/stores" className="btn-outline label px-10 py-4">
              <T k="sections.hero.book-an-eye-test">Book an Eye Test</T>
            </Link>
          </div>

          <div className="mt-12">
            <p className="label mb-3 text-ink-muted"><T k="sections.hero.shopping-for">Shopping for</T></p>
            <ul className="flex gap-2">
              {AUDIENCES.map((audience) => (
                <li key={audience.label}>
                  <Link
                    href={audience.href}
                    className="label block border border-line px-6 py-3 text-ink-soft transition-colors hover:border-ink hover:text-ink"
                  >
                    {audience.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Portrait — pushed past the container edge on large screens. */}
        <div className="relative animate-rise [animation-delay:200ms] lg:-mr-10">
          <EditSpot label="The portrait" keys={["copy.home.hero.image", "copy.home.hero.alt"]}>
            <div className="deco-frame relative aspect-[4/5] overflow-hidden bg-paper-sunk lg:aspect-[5/6]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={copy("copy.home.hero.image")}
                alt={copy("copy.home.hero.alt")}
                className="h-full w-full object-cover"
                fetchPriority="high"
              />
            </div>
          </EditSpot>

          {/* Caption card overlapping the image corner. */}
          <figcaption className="absolute -bottom-5 left-4 max-w-[15rem] border border-line bg-paper-raised px-6 py-5 lg:-left-10">
            <p className="label text-brass"><T k="sections.hero.now-showing">Now Showing</T></p>
            <p className="display mt-2 text-xl leading-tight"><T k="sections.hero.the-autumn-eyewear-edit">The Autumn Eyewear Edit</T></p>
            <Link
              href="/shop?sort=newest"
              className="label link-rule mt-3 inline-block text-ink-soft"
            >
              <T k="sections.hero.view-the-edit">View the edit →</T>
            </Link>
          </figcaption>
        </div>
      </div>

      <hr className="rule-deco mx-auto max-w-[1500px]" />
    </section>
  );
}
