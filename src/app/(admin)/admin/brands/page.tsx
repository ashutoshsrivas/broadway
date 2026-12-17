import { db } from "@/lib/db";
import { BrandManager } from "@/components/admin/BrandManager";

export const dynamic = "force-dynamic";

/**
 * Brands, on a screen of their own.
 *
 * This lived at the bottom of the Categories page, under a heading that only
 * appeared once you had scrolled past every category. The shop asked for "an
 * option to add more brands", which there already was -- the Add Brand form
 * was simply somewhere nobody would look for it. Being hard to find is the
 * same as not existing, so it has its own sidebar entry now.
 */
export default async function AdminBrandsPage() {
  const brands = await db.brand.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });

  const listed = brands.filter((b) => b.isListed).length;

  return (
    <>
      <p className="label text-brass">Catalogue</p>
      <h1 className="display mt-3 text-4xl">Brands</h1>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-soft">
        Every house the shop carries. Add one with the form at the bottom. Upload an image per
        house and choose where it appears — the brand strip needs an image, the arrivals deck and
        the featured roll-call do not. &ldquo;Listed&rdquo; is what puts a house in the menu and on
        the Shop by Brand page: {listed} of {brands.length} are listed now.
      </p>
      <hr className="rule-deco mt-6 mb-8" />

      <BrandManager
        initial={brands.map((b) => ({
          id: b.id,
          name: b.name,
          slug: b.slug,
          logoUrl: b.logoUrl,
          tileUrl: b.tileUrl,
          bannerUrl: b.bannerUrl,
          description: b.description,
          isFeatured: b.isFeatured,
          showInNewArrivals: b.showInNewArrivals,
          showInBrandStrip: b.showInBrandStrip,
          isStoreExclusive: b.isStoreExclusive,
          isListed: b.isListed,
          accentHex: b.accentHex,
          surfaceHex: b.surfaceHex,
          showInLogoRow: b.showInLogoRow,
          showInDesignerEdit: b.showInDesignerEdit,
          showInMenuTop: b.showInMenuTop,
          showInMenuLuxury: b.showInMenuLuxury,
          posterHasLogo: b.posterHasLogo,
          isPremium: b.isPremium,
          story: b.story,
          storyImageUrl: b.storyImageUrl,
          productCount: b._count.products,
        }))}
      />
    </>
  );
}
