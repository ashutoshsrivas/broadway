import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { productCardSelect } from "@/lib/catalog";
import { ProductCard } from "@/components/store/ProductCard";
import { BrandLogo } from "@/components/BrandLogo";
import { brandTheme } from "@/lib/brand-theme";
import { SETTING_KEYS, getSettings } from "@/lib/settings";
import { brandEnquiryLink } from "@/lib/whatsapp";
import { T } from "@/components/edit/T";
import { sentenceCase } from "@/lib/sentence-case";

const BRAND_TAKE = 12;
const SHOP_TAKE = 8;

async function getBrand(slug: string) {
  return db.brand.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      bannerUrl: true,
      tileUrl: true,
      description: true,
      accentHex: true,
      surfaceHex: true,
      posterHasLogo: true,
      isPremium: true,
      story: true,
      storyImageUrl: true,
    },
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const brand = await getBrand(slug);
  if (!brand) return { title: "Brand not found" };

  return {
    title: brand.name,
    description:
      brand.description?.slice(0, 160) ??
      `${brand.name} eyewear at Broadway Opticians — fitted by our own opticians.`,
  };
}

/**
 * One house's page, dressed in that house's own colours.
 *
 * The shop asked for each brand page to take its cues from the brand's own
 * website, and the two colours it sets in the admin — the signature colour and
 * the canvas — carry the whole page: the cover, the rules, the headings, the
 * buttons. See lib/brand-theme.ts for why the text colour is derived from
 * those rather than being a third thing to choose.
 *
 * The frames themselves stay on the shop's own paper. A grid of photographs,
 * prices and Save badges laid over a house's near-black canvas stops being
 * readable, and these are Broadway's prices on Broadway's terms — the brand
 * dresses its own story, not our till.
 */
export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const brand = await getBrand(slug);
  if (!brand) notFound();

  const [products, settings] = await Promise.all([
    db.product.findMany({
      where: { status: "ACTIVE", brandId: brand.id },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      take: BRAND_TAKE,
      select: productCardSelect,
    }),
    getSettings(),
  ]);

  // A house we list but have nothing on the shelf for still gets a page: the
  // cover, the story and a way to ask. It used to redirect straight out to
  // WhatsApp, which threw the visitor off the site before they had seen
  // anything, left the house with no page for a search engine to find, and
  // made every newly listed brand a dead link.
  const inStock = products.length > 0;
  const enquiry = brandEnquiryLink(brand.name, settings[SETTING_KEYS.whatsappNumber]);

  // When the brand's own frames run out, the shop carries on underneath rather
  // than the page simply stopping. With nothing of theirs on the shelf it is
  // the only grid on the page, so it is given more to show.
  const more = await db.product.findMany({
    where: { status: "ACTIVE", brandId: { not: brand.id } },
    orderBy: { createdAt: "desc" },
    take: inStock ? SHOP_TAKE : SHOP_TAKE * 2,
    select: productCardSelect,
  });

  // The cover is the house's own poster, or nothing. It used to fall back to
  // the strip photograph, which meant a house with no poster of its own got a
  // lifestyle shot stretched to 16:9 and dimmed under a wash — the shop asked
  // for the plainer answer instead: no poster, logo centred on the house's own
  // colour. A poster that already carries the logo is left alone — printing
  // ours over the top of theirs is the one thing a brand will notice.
  const poster = brand.bannerUrl;

  // The photograph beside the story. The strip photo stands in when no story
  // photo has been uploaded, so one upload dresses both the homepage strip and
  // this section rather than the shop having to supply the same picture twice.
  const houseImage = brand.storyImageUrl ?? brand.tileUrl;
  const theme = brandTheme(brand);
  const coverFill = brand.accentHex?.trim() || brand.surfaceHex?.trim() || null;
  const showLogoOverPoster = Boolean(brand.logoUrl) && !brand.posterHasLogo;

  return (
    <div style={theme.style} className="bg-[var(--brand-surface)] text-[var(--brand-ink)]">
      {/* ── Cover ── */}
      <section
        // 16:9, because the shop supplies these at 1920x1080 and a cover sized
        // in viewport height crops a different slice off every screen. The
        // floor is for narrow phones, where 16:9 is only ~210px tall and the
        // house name and breadcrumb would have nowhere to sit.
        //
        // w-full is load-bearing, and its absence was a real bug: with only a
        // ratio and a max height, a cap that bites makes the ratio give back
        // WIDTH to keep itself, so on a wide short window the cover shrank to
        // 1351px of a 1920px screen and left a band of empty paper down the
        // right. A definite width means the ratio can only drive the height,
        // the cap trims that, and object-cover takes the crop off the picture
        // where it belongs.
        className="relative isolate aspect-[16/9] w-full max-h-[80svh] min-h-[20rem] overflow-hidden bg-ink"
        style={!poster && coverFill ? { backgroundColor: coverFill } : undefined}
      >
        {poster && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={poster}
            alt=""
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}

        {/* The wash is for legibility over a photograph. On a flat brand
            colour there is nothing to wash out, and darkening the shop's
            chosen colour would be a different colour. */}
        {poster && (
          <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/35 to-ink/25" />
        )}

        {/* No poster: the logo sits centred on the house colour, large. */}
        {!poster && brand.logoUrl && (
          <div className="absolute inset-0 flex items-center justify-center px-8">
            <BrandLogo
              src={brand.logoUrl}
              name={brand.name}
              priority
              invert={Boolean(coverFill)}
              className="h-24 w-[min(26rem,80vw)] lg:h-32"
            />
          </div>
        )}

        <div className="relative mx-auto flex h-full max-w-[1500px] flex-col justify-end px-5 pb-12 lg:px-10 lg:pb-16">
          <nav className="label mb-auto pt-8 text-paper/60" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-paper">
              <T k="page.brands.slug.home">Home</T>
            </Link>
            <span className="mx-2 text-brass">/</span>
            <Link href="/shop-by-brand" className="hover:text-paper">
              <T k="page.brands.slug.brands">Brands</T>
            </Link>
            <span className="mx-2 text-brass">/</span>
            <span className="text-paper">{brand.name}</span>
          </nav>

          {poster && showLogoOverPoster ? (
            <BrandLogo
              src={brand.logoUrl!}
              name={brand.name}
              align="left"
              className="h-14 w-[16rem] lg:h-20"
            />
          ) : poster || !brand.logoUrl ? (
            <h1 className="display text-[clamp(2.5rem,7vw,5rem)] text-paper">{brand.name}</h1>
          ) : (
            // The logo is already centred above; the name is still needed for
            // the page's heading, just not shown twice.
            <h1 className="sr-only">{brand.name}</h1>
          )}
        </div>
      </section>

      {/* ── About the house ── */}
      {brand.description && (
        <section className="border-b border-[var(--brand-rule)]">
          <div className="mx-auto max-w-3xl px-5 py-16 text-center lg:py-20">
            <p className="label text-[var(--brand)]"><T k="page.brands.slug.the-house">The House</T></p>
            <hr
              className="mx-auto mt-5 w-16 border-0 border-t-2 border-[var(--brand)]"
              aria-hidden="true"
            />
            <p className="mt-6 whitespace-pre-line text-[1.05rem] leading-relaxed text-[var(--brand-ink-soft)]">
              {sentenceCase(brand.description, [brand.name])}
            </p>
          </div>
        </section>
      )}

      {/* ── The long read ──
           Every house gets this, premium or not. It was gated on isPremium,
           which meant most houses had a page that stopped at the cover: the
           flag decides how a house is promoted elsewhere, not whether it is
           allowed a story. Houses without one show the placeholder, which is
           the prompt to go and write it. */}
      <section className="border-b border-[var(--brand-rule)] grain">
        <div className="mx-auto grid max-w-[1500px] gap-10 px-5 py-16 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-10 lg:py-24">
          <div className="deco-frame relative aspect-[4/5] overflow-hidden bg-[var(--brand-rule)] lg:order-last">
            {houseImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={houseImage}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="label absolute inset-0 flex items-center justify-center px-6 text-center text-[0.6rem] leading-relaxed text-[var(--brand-ink-soft)]">
                <T k="page.brands.slug.placeholder-upload-a-photograph-for-this">Placeholder — upload a photograph for this house under
                Categories &amp; Brands</T>
              </span>
            )}
          </div>

          <div>
            <p className="label-lg text-[var(--brand)]"><T k="page.brands.slug.the-house-2">The House</T></p>
            <h2 className="display mt-4 text-[clamp(1.8rem,4.5vw,3rem)] leading-[1.1]">
              {brand.name}
            </h2>

            {brand.story ? (
              <div className="mt-6 space-y-4 text-[0.95rem] leading-relaxed text-[var(--brand-ink-soft)]">
                {brand.story.split(/\n{2,}/).map((para, i) => (
                  <p key={i}>{sentenceCase(para, [brand.name])}</p>
                ))}
              </div>
            ) : (
              <p className="label mt-6 max-w-md border border-dashed border-[var(--brand-rule)] px-5 py-4 text-[0.55rem] leading-relaxed text-[var(--brand-ink-soft)]">
                <T k="page.brands.slug.placeholder-the-story-for-this-house">Placeholder — the story for this house has not arrived yet.
                Paste it under Categories &amp; Brands and it appears here.</T>
              </p>
            )}

            <Link
              href={`/shop?brand=${brand.slug}`}
              className="label mt-9 inline-block border border-[var(--brand)] px-10 py-4 text-[var(--brand)] transition-opacity hover:opacity-70"
            >
              <T k="page.brands.slug.shop-the-collection">Shop the Collection</T>
            </Link>
          </div>
        </div>
      </section>

      {inStock ? (
        /* ── Their frames ──
           On the house's own canvas while that canvas is light, so the page
           does not run cream-white-cream through the middle of itself. The
           original rule was that a grid of photographs and prices has to stay
           legible whatever colour the house picks -- that was about dark
           canvases, and it still holds: on one, this drops back to the shop's
           paper rather than printing prices on near-black. */
        <section
          className={
            theme.onDark
              ? "bg-paper text-ink"
              : "bg-[var(--brand-surface)] text-[var(--brand-ink)]"
          }
        >
          <div className="mx-auto max-w-[1500px] px-5 py-16 lg:px-10 lg:py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="block h-0.5 w-12 bg-[var(--brand)]" aria-hidden="true" />
                <h2 className="display mt-4 text-[clamp(1.6rem,3.5vw,2.5rem)]">
                  {brand.name} <em><T k="page.brands.slug.frames">frames</T></em>
                </h2>
              </div>
              <Link
                href={`/shop?brand=${brand.slug}`}
                className="label link-rule pb-1 text-[var(--brand)]"
              >
                <T k="page.brands.slug.filter-sort-all">Filter &amp; sort all</T> {brand.name} →
              </Link>
            </div>

            <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4 lg:gap-x-7">
              {products.map((product, i) => (
                <li key={product.id}>
                  <ProductCard product={product} priority={i < 4} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : (
        /* ── Nothing listed yet, so the ask is the page ──
           This used to open "Not on the shelf today" and go on to explain
           that the house was ordered in rather than stocked. True, and the
           shop would rather not lead with it: what a customer wants from
           this page is a way to ask, not an account of how the stockroom
           works. So it asks what they are after. Nothing here claims the
           frame is in the back either -- the invitation is the whole page.

           It stays in the house's colours. It is still their page. */
        <section className="mx-auto max-w-2xl px-5 py-16 text-center lg:py-24">
          <span className="mx-auto block h-0.5 w-12 bg-[var(--brand)]" aria-hidden="true" />
          <h2 className="display mt-6 text-[clamp(1.6rem,3.5vw,2.4rem)] leading-[1.15]">
            <T k="page.brands.slug.something-particular-in">Something particular in</T> <em><T k="page.brands.slug.mind">mind?</T></em>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-[0.95rem] leading-relaxed text-[var(--brand-ink-soft)]">
            <T k="page.brands.slug.the">The</T> {brand.name} <T k="page.brands.slug.range-runs-wider-than-any-one-page">range runs wider than any one page.
            Tell us the shape, the colour, or a model number if you have one, and we will come
            straight back to you.</T>
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <a
              href={enquiry}
              target="_blank"
              rel="noopener noreferrer"
              className="label inline-block bg-[var(--brand)] px-10 py-4 text-[var(--brand-surface)] transition-opacity hover:opacity-85"
            >
              <T k="page.brands.slug.ask-about">Ask about</T> {brand.name}
            </a>
            <Link
              href="/shop-by-brand"
              className="label inline-block border border-[var(--brand-rule)] px-10 py-4 text-[var(--brand-ink)] transition-colors hover:border-[var(--brand)]"
            >
              <T k="page.brands.slug.every-house-we-carry">Every House We Carry</T>
            </Link>
          </div>
        </section>
      )}

      {/* ── …and the shop carries on ──
          Back on Broadway's paper, which is the point: the house's page has
          ended and this is the rest of the shop. */}
      {more.length > 0 && (
        <section className="border-t border-line bg-paper-raised text-ink">
          <div className="mx-auto max-w-[1500px] px-5 py-16 lg:px-10 lg:py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                {/* One heading for both cases now. It used to say "In the
                    Meantime / On the shelf now" when the house had nothing
                    listed, which only means something as a contrast with the
                    house above it -- it told the reader, in the politest
                    possible way, that what they came for was not here. */}
                <p className="label text-brass">Keep Looking</p>
                <h2 className="display mt-3 text-[clamp(1.6rem,3.5vw,2.5rem)]">
                  <T k="page.brands.slug.more-from-the">More from the</T> <em><T k="page.brands.slug.shop">shop</T></em>
                </h2>
              </div>
              <Link href="/shop" className="label link-rule pb-1 text-ink-soft">
                <T k="page.brands.slug.browse-everything">Browse everything →</T>
              </Link>
            </div>

            <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4 lg:gap-x-7">
              {more.map((product) => (
                <li key={product.id}>
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>

            <div className="mt-12 text-center">
              <Link href="/shop" className="btn-ink label inline-block px-12 py-4">
                <T k="page.brands.slug.shop-all-eyewear">Shop All Eyewear</T>
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
