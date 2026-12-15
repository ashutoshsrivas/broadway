import Link from "next/link";
import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { getSettings } from "@/lib/settings";
import { pageCopy } from "@/lib/page-copy";
import { EditSpot } from "@/components/edit/EditSpot";
import { BrandLogo } from "@/components/BrandLogo";
import { db } from "@/lib/db";
import { T } from "@/components/edit/T";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop by Brand",
  description: "Every eyewear house Broadway Opticians carries, listed A to Z.",
};

/**
 * Every house we carry, as their own marks, grouped A–Z.
 *
 * There used to be two of these: an "Our Brands" wall of logos and a separate
 * "Shop by Brand" list of names, which meant two menu entries, two pages and
 * two answers to the same question. The shop asked for one. So the names now
 * live in the dropdown — quick to scan, alphabetical — and this page, the one
 * the dropdown opens, is where the logos get the room to be looked at.
 *
 * Every house is clickable whether or not there is stock behind it. A house
 * with an empty shelf still has a page, and that page does the asking.
 */
export default async function ShopByBrandPage() {
  const copy = pageCopy(await getSettings());
  const brands = await db.brand.findMany({
    where: { isListed: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      _count: { select: { products: { where: { status: "ACTIVE" } } } },
    },
  });

  // Anything that does not start with a letter — a numeral, an accent — is
  // filed under # rather than creating a group of its own with one row in it.
  const groups = new Map<string, typeof brands>();
  for (const brand of brands) {
    const first = brand.name.trim().charAt(0).toUpperCase();
    const key = /[A-Z]/.test(first) ? first : "#";
    const list = groups.get(key) ?? [];
    list.push(brand);
    groups.set(key, list);
  }

  const letters = [...groups.keys()].sort((a, b) =>
    a === "#" ? 1 : b === "#" ? -1 : a.localeCompare(b),
  );

  const withoutLogo = brands.filter((b) => !b.logoUrl).length;

  return (
    <>
      <EditSpot
        label="The masthead"
        keys={["copy.brands.eyebrow", "copy.brands.title", "copy.brands.blurb"]}
      >
        <PageHeader
          eyebrow={copy("copy.brands.eyebrow")}
          title={copy("copy.brands.title")}
          blurb={copy("copy.brands.blurb")}
        />
      </EditSpot>

      {letters.length > 0 && (
        // The jump bar. Sticky on a phone, where the list is longest and the
        // scroll is slowest.
        <nav
          aria-label="Jump to a letter"
          className="sticky top-[var(--site-chrome,0px)] z-30 border-y border-line bg-paper-raised/95 backdrop-blur-sm"
        >
          <ul className="mx-auto flex max-w-[1500px] flex-wrap justify-center gap-x-3 gap-y-1.5 px-5 py-3 lg:px-10">
            {letters.map((letter) => (
              <li key={letter}>
                <a
                  href={`#letter-${letter === "#" ? "other" : letter}`}
                  className="label block px-1.5 py-1 text-[0.7rem] text-ink-soft transition-colors hover:text-brass"
                >
                  {letter}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <section className="mx-auto max-w-[1500px] px-5 py-12 lg:px-10 lg:py-16">
        {letters.length === 0 ? (
          <p className="py-16 text-center text-sm text-ink-muted"><T k="page.shopbybrand.no-brands-yet">No brands yet.</T></p>
        ) : (
          letters.map((letter) => (
            <div
              key={letter}
              id={`letter-${letter === "#" ? "other" : letter}`}
              className="mb-10 scroll-mt-32 last:mb-0"
            >
              {/* The letter itself is not drawn. The shop wanted the groups
                  kept — the order, and the break between one letter and the
                  next — without a row of large initials marching down the
                  page. The rule carries the break on its own. The heading
                  stays for screen readers and for the jump bar's anchors,
                  which would otherwise land on an unlabelled block. */}
              <h2 className="sr-only">{letter === "#" ? "Other" : letter}</h2>
              <hr className="border-0 border-t border-line" aria-hidden="true" />

              {/* Each cell carries its own border rather than the grid being
                  one sheet of rule-colour showing through the gaps: a letter
                  group rarely fills its last row, and that trick leaves a
                  grey block sitting where the missing houses would be. */}
              <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {groups.get(letter)!.map((brand) => (
                  <li key={brand.id}>
                    <BrandCell brand={brand} count={brand._count.products} />
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}

        <p className="mt-10 text-center text-xs text-ink-muted">
          <T k="page.shopbybrand.don-t-see-a-house-you">Don&rsquo;t see a house you&rsquo;re after? Message us and we&rsquo;ll come straight back to you.</T>
        </p>

        {withoutLogo > 0 && (
          // Said out loud rather than left as a page of grey wordmarks nobody
          // can explain. The shop sees this; a shopper reads it as a list.
          <p className="label mt-4 text-center text-[0.55rem] text-ink-muted">
            <T k="page.shopbybrand.placeholder">Placeholder —</T> {withoutLogo} <T k="page.shopbybrand.house">house</T>{withoutLogo === 1 ? "" : "s"} <T k="page.shopbybrand.shown-by-name-because-no-logo">shown by name because no
            logo has been uploaded yet. Add one under Categories &amp; Brands.</T>
          </p>
        )}
      </section>
    </>
  );
}

/**
 * One house on the wall.
 *
 * The logo sits at reduced opacity and comes up to full on hover, which evens
 * out a wall of marks drawn at wildly different weights. A house with nothing
 * on the shelf is marked "Enquire" but still opens its own page — the asking
 * happens there, not in a link that throws the visitor off the site.
 */
function BrandCell({
  brand,
  count,
}: {
  brand: { name: string; slug: string; logoUrl: string | null };
  count: number;
}) {
  const stocked = count > 0;

  return (
    <Link
      href={`/brands/${brand.slug}`}
      title={stocked ? `Shop ${brand.name}` : `Enquire about ${brand.name}`}
      className="group relative flex aspect-[3/2] items-center justify-center border border-line bg-paper p-6 transition-colors hover:border-brass/40 hover:bg-paper-sunk"
    >
      {brand.logoUrl ? (
        <BrandLogo
          src={brand.logoUrl}
          name={brand.name}
          className="h-14 w-[70%] opacity-70 transition-opacity duration-300 group-hover:opacity-100"
        />
      ) : (
        // No logo uploaded yet — the name set in the house face reads as a
        // deliberate wordmark rather than a missing image.
        <span className="label-lg px-4 text-center text-ink-soft transition-colors duration-300 group-hover:text-ink">
          {brand.name}
        </span>
      )}

      <span
        className={`label absolute bottom-3 right-3 flex items-center gap-1.5 text-[0.5rem] transition-colors ${
          stocked ? "text-ink-muted" : "text-ink-muted group-hover:text-brass"
        }`}
      >
        {stocked ? (
          count
        ) : (
          <>
            <MessageCircle className="h-3 w-3" strokeWidth={1.5} />
            <T k="page.shopbybrand.enquire">Enquire</T>
          </>
        )}
      </span>
    </Link>
  );
}
