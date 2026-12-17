import Link from "next/link";
import { db } from "@/lib/db";
import { productCardSelect } from "@/lib/catalog";
import { Hero } from "@/components/sections/Hero";
import { HeroSlider } from "@/components/sections/HeroSlider";
import { HeroLookbook } from "@/components/sections/HeroLookbook";
import { NewArrivalsDeck } from "@/components/sections/NewArrivalsDeck";
import { DiscoverSplit } from "@/components/sections/DiscoverSplit";
import { ServiceRail } from "@/components/sections/ServiceRail";
import { ProductRail } from "@/components/sections/ProductRail";
import { LegacyBand } from "@/components/sections/LegacyBand";
import { BrandStripScroll } from "@/components/sections/BrandStripScroll";
import { MustHaveSpotlight } from "@/components/sections/MustHaveSpotlight";
import { IntroducingBrand } from "@/components/sections/IntroducingBrand";
import { InstagramBand } from "@/components/sections/InstagramBand";
import { BrandBlocks } from "@/components/sections/BrandBlock";
import { CategoryBoxes } from "@/components/sections/CategoryBoxes";
import { BrandLogoRow } from "@/components/sections/BrandLogoRow";
import { DesignerEdit } from "@/components/sections/DesignerEdit";
import { HomeServiceBand } from "@/components/sections/HomeServiceBand";
import { SETTING_KEYS, getSettings, settingInt, settingOn } from "@/lib/settings";
import { pageCopy } from "@/lib/page-copy";
import { getBrandBlocks, PLACEMENTS } from "@/lib/home-blocks";
import { getTrustBoxes } from "@/lib/trust";
import { getHomeService } from "@/lib/home-service";
import { NEW_FOR_DAYS, newArrivalCutoff } from "@/lib/product-status";
import { T } from "@/components/edit/T";

export default async function HomePage() {
  // One round of parallel queries for the whole page — each section is a pure
  // renderer, so nothing below fetches on its own.
  const settings = await getSettings();
  const copy = pageCopy(settings);

  // How long a frame counts as new, and how many cards a phone shows: both
  // set in the admin panel, both needed before the queries below.
  const newDays = settingInt(settings, SETTING_KEYS.newArrivalsDays, NEW_FOR_DAYS);
  const newCutoff = newArrivalCutoff(newDays);
  const mobileLimit = settingInt(settings, SETTING_KEYS.mobileGridCount, 6);
  const heroStyle = settings[SETTING_KEYS.heroStyle] ?? "lookbook";

  const [
    banners,
    featured,
    brands,
    discoverPanels,
    newArrivalBrands,
    instaPosts,
    brandBlocks,
    trustBoxes,
    logoRowBrands,
    editHouses,
    homeCategories,
  ] = await Promise.all([
    db.banner.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true, mediaUrl: true, mediaUrlMobile: true, mediaType: true, posterUrl: true,
        eyebrow: true, kicker: true, heading: true, indexLabel: true,
        subheading: true, ctaLabel: true, ctaHref: true, href: true, align: true,
        overlay: true, durationMs: true, artworkOnly: true, focusY: true,
      },
    }),
    db.product.findMany({
      where: { status: "ACTIVE", isFeatured: true },
      orderBy: { sortOrder: "asc" },
      take: 8,
      select: productCardSelect,
    }),
    // The strip needs an image as well as the flag — an entry without one is
    // just a gap in the run.
    //
    // Either photograph will do. The strip photo and the one beside the story
    // on the brand page are the same picture by design, so whichever of the
    // two the shop uploaded is the one both places use.
    db.brand.findMany({
      where: {
        showInBrandStrip: true,
        OR: [{ tileUrl: { not: null } }, { storyImageUrl: { not: null } }],
      },
      orderBy: { sortOrder: "asc" },
      take: 20,
      select: {
        id: true, name: true, slug: true, tileUrl: true, storyImageUrl: true, logoUrl: true,
      },
    }),
    db.discoverPanel.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true, eyebrow: true, heading: true,
        mediaUrl: true, posterUrl: true, href: true, overlay: true,
        backdropHex: true,
      },
    }),
    // Brands tabbed in the arrivals deck, each with its own newest stock.
    db.brand.findMany({
      where: { showInNewArrivals: true },
      orderBy: { sortOrder: "asc" },
      take: 8,
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        // "New on the rack" means exactly that: a frame shows here for the
        // configured number of days and falls off the day after, with no
        // flag for anyone to remember to clear.
        products: {
          where: { status: "ACTIVE", createdAt: { gte: newCutoff } },
          orderBy: { createdAt: "desc" },
          take: 6,
          select: productCardSelect,
        },
      },
    }),
    db.instagramPost.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      take: 12,
      select: { id: true, imageUrl: true, href: true, caption: true },
    }),
    getBrandBlocks(),
    getTrustBoxes(),
    // The six houses under the must-have spotlight. A logo is the whole
    // point of the row, so a brand without one is not asked for.
    db.brand.findMany({
      where: { showInLogoRow: true, logoUrl: { not: null } },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      take: 6,
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        _count: { select: { products: { where: { status: "ACTIVE" } } } },
      },
    }),
    // The designer edit, under For Him / For Her. Each house brings a few of
    // its own frames; a house with none still gets its card, so the band
    // stays the list of houses the shop chose rather than a list of what
    // happens to be in stock this week.
    db.brand.findMany({
      where: { showInDesignerEdit: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      take: 12,
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        accentHex: true,
        surfaceHex: true,
        products: {
          where: { status: "ACTIVE" },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
          take: 3,
          select: {
            id: true,
            name: true,
            slug: true,
            images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true } },
          },
        },
      },
    }),
    db.category.findMany({
      where: { isActive: true, showOnHome: true },
      orderBy: { sortOrder: "asc" },
      take: 8,
      select: { id: true, name: true, slug: true, imageUrl: true },
    }),
  ]);

  const homeService = getHomeService(settings);
  const categoryMode = settings[SETTING_KEYS.categoryBoxesMode] ?? "hidden";

  // The two admin-picked bands. Each is skipped entirely when nothing is
  // chosen, rather than falling back to an arbitrary product or brand — a
  // homepage slot showing something nobody selected is worse than no slot.
  const mustHaveId = settings[SETTING_KEYS.mustHaveProductId];
  const mustHave = mustHaveId
    ? await db.product.findFirst({
        where: { id: mustHaveId, status: "ACTIVE" },
        select: {
          id: true, name: true, slug: true, mrp: true, price: true,
          brand: { select: { name: true } },
          images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true } },
          variants: {
            orderBy: { createdAt: "asc" },
            select: { id: true, colorName: true, colorHex: true, stock: true, priceOverride: true },
          },
        },
      })
    : null;

  const introBrandId = settings[SETTING_KEYS.introducingBrandId];
  const introBrand = introBrandId
    ? await db.brand.findUnique({
        where: { id: introBrandId },
        select: {
          name: true,
          slug: true,
          products: {
            where: { status: "ACTIVE" },
            orderBy: { createdAt: "desc" },
            take: 4,
            select: {
              id: true, name: true, slug: true, mrp: true, price: true,
              images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true } },
            },
          },
        },
      })
    : null;

  // A brand with nothing new has an empty tab, which reads as a mistake —
  // drop it rather than show it.
  const arrivalBrands = newArrivalBrands.filter((b) => b.products.length > 0);

  return (
    <>
      {/* The banner deck is admin-managed and may legitimately be empty — a
          fresh install, or every slide switched off mid-campaign. The original
          static hero stands in so the homepage never opens on a void. */}
      {/* The poster runs behind the header. The pull-up is the header's own
          measured height, so the two cannot drift apart — and the lookbook,
          which is a composed band rather than a full-bleed photograph, keeps
          its own top edge clear of it. */}
      {/* Every hero style runs behind the chrome, because the header goes
          transparent over it — a transparent header above a hero that did
          not would be cream type on a cream page. */}
      <div className="hero-behind-chrome">
        {banners.length === 0 ? (
          <Hero copy={copy} />
        ) : heroStyle === "lookbook" ? (
          <HeroLookbook
            slides={banners}
            eyebrow={settings[SETTING_KEYS.heroEyebrow] || "The Lookbook"}
          />
        ) : (
          <HeroSlider slides={banners} />
        )}
      </div>

      <NewArrivalsDeck
        brands={arrivalBrands}
        newDays={newDays}
        tabStyle={
          (settings[SETTING_KEYS.newArrivalsTabs] as "logo" | "name" | "both") ?? "logo"
        }
      />

      {/* A brand block directly under New on the Rack, chosen in the admin. */}
      <BrandBlocks
        blocks={brandBlocks[PLACEMENTS.underNewArrivals]}
        whatsapp={settings[SETTING_KEYS.whatsappNumber]}
      />

      <CategoryBoxes mode={categoryMode} categories={homeCategories} />

      <DiscoverSplit panels={discoverPanels} />

      {/* The houses the shop is pushing, each with a few of its frames. */}
      <DesignerEdit
        houses={editHouses}
        eyebrow={settings[SETTING_KEYS.designerEditEyebrow]}
        heading={settings[SETTING_KEYS.designerEditHeading]}
      />

      {mustHave && mustHave.variants.length > 0 && (
        <MustHaveSpotlight
          product={mustHave}
          heading={settings[SETTING_KEYS.mustHaveHeading] || "Eyewear You Must Have!"}
        />
      )}

      {/* Six houses, as their own logos. Off unless the shop turns it on;
          which houses appear is set per brand, under Brands. */}
      {settingOn(settings, SETTING_KEYS.logoRowEnabled) && (
        <BrandLogoRow
          brands={logoRowBrands.map((b) => ({
            id: b.id,
            name: b.name,
            slug: b.slug,
            logoUrl: b.logoUrl,
            stocked: b._count.products > 0,
          }))}
          heading={settings[SETTING_KEYS.logoRowHeading]}
        />
      )}

      <BrandStripScroll
        brands={brands.map((b) => ({ ...b, tileUrl: (b.tileUrl ?? b.storyImageUrl)! }))}
      />

      <ServiceRail boxes={trustBoxes} />

      {introBrand && (
        <IntroducingBrand
          brand={{ name: introBrand.name, slug: introBrand.slug }}
          products={introBrand.products}
          eyebrow={settings[SETTING_KEYS.introducingEyebrow] || "Introducing"}
        />
      )}

      <InstagramBand
        posts={instaPosts}
        handle={settings[SETTING_KEYS.instagramHandle] || "@broadwayopticals"}
        profileUrl={settings[SETTING_KEYS.instagramUrl] || "https://instagram.com"}
        heading={settings[SETTING_KEYS.instagramHeading] || "Follow Along"}
      />

      <ProductRail
        eyebrow="Featured Picks"
        title={
          <>
            <T k="page.page.this-season-s">This season&rsquo;s</T> <em><T k="page.page.best-sellers">best sellers</T></em>
          </>
        }
        blurb="The frames leaving our shelves fastest, chosen by the people who fit them."
        href="/shop"
        products={featured}
        mobileLimit={mobileLimit}
        newDays={newDays}
      />

      {/* "Shop the Brand", then the second block below it — both are brands
          the shop picks, shown as their own logo on their own colour. */}
      <BrandBlocks
        blocks={brandBlocks[PLACEMENTS.afterRails]}
        whatsapp={settings[SETTING_KEYS.whatsappNumber]}
      />

      <HomeServiceBand content={homeService} />


      <LegacyBand copy={copy} />


      {/* Closing call to the stores — the part of the business a website can't replace. */}
      <section className="mx-auto max-w-[1500px] px-5 py-20 lg:px-10 lg:py-28">
        <div className="deco-frame border border-line bg-paper-raised px-6 py-14 text-center lg:px-16 lg:py-20">
          <p className="label text-brass"><T k="page.page.book-an-appointment">Book an Appointment</T></p>
          <h2 className="display mx-auto mt-4 max-w-2xl text-[clamp(1.85rem,4vw,3rem)]">
            <T k="page.page.a-frame-is-only-right-once">A frame is only right once it&rsquo;s</T> <em><T k="page.page.fitted">fitted</T></em>.
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-[0.95rem] leading-relaxed text-ink-soft">
            <T k="page.page.walk-into-any-broadway-store-for">Walk into any Broadway store for a complimentary eye test, a lens consultation and a
            fitting on the house — whether you bought the frame from us or not.</T>
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/stores" className="btn-ink label px-10 py-4">
              <T k="page.page.find-a-store">Find a Store</T>
            </Link>
            <Link href="/contact" className="btn-outline label px-10 py-4">
              <T k="page.page.talk-to-an-optician">Talk to an Optician</T>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
