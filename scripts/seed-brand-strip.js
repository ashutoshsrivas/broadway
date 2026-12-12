#!/usr/bin/env node
/**
 * Puts the ten houses the shop asked for into the homepage brand strip, in
 * the order they gave, and takes the previous seven out.
 *
 * The photographs are placeholders: licensed stock, the same source the
 * strip has always used. They are NOT each house's own campaign imagery --
 * that has to come from the brand's dealer pack, and the shop uploads it per
 * brand under Admin -> Brands -> Strip photo.
 *
 * Likewise the marks. Four are already in the repository; the other six fall
 * back to the house's name set in the shop's own type until an official file
 * is uploaded under Logo.
 */
const { PrismaClient } = require("@prisma/client");
const db = new PrismaClient();

const PHOTO = (id) => `https://images.unsplash.com/${id}?w=900&q=80&auto=format&fit=crop`;

// slug, the mark if the repository already holds one, a placeholder photograph
const STRIP = [
  ["kuboraum", null, "photo-1552337557-45792b252a2e"],
  ["john-dalia", null, "photo-1572631382901-cf1a0a6087cb"],
  ["dita", null, "photo-1605813808456-26c16c0dfb77"],
  ["gucci", "/brands/gucci.svg", "photo-1552954277-0c45bd503b54"],
  ["zegna", "/brands/zegna.svg", "photo-1496345875659-11f7dd282d1d"],
  ["cutler-and-gross", null, "photo-1587987746776-302404b98970"],
  ["maybach", null, "photo-1564086334005-5c65e4f9f242"],
  ["bottega-veneta", "/brands/bottega-veneta.svg", "photo-1572635196237-14b3f281503f"],
  ["saint-laurent", "/brands/saint-laurent.svg", "photo-1477814670986-8d8dccc5640d"],
  ["off-white", null, "photo-1548306530-3ece53b754b3"],
];

(async () => {
  // Clear the strip first, so houses the shop has since replaced do not
  // linger behind the ten. Their photographs are left on the record: taking
  // one out of the strip is not a reason to throw its picture away.
  const cleared = await db.brand.updateMany({
    where: { showInBrandStrip: true },
    data: { showInBrandStrip: false },
  });

  let n = 0;
  for (const [slug, logoUrl, photo] of STRIP) {
    const brand = await db.brand.findUnique({ where: { slug } });
    if (!brand) {
      console.warn(`!! ${slug} is not in the catalogue, skipped`);
      continue;
    }
    await db.brand.update({
      where: { slug },
      data: {
        showInBrandStrip: true,
        sortOrder: n,
        // A mark already uploaded by the shop beats one from the repository.
        logoUrl: brand.logoUrl ?? logoUrl,
        // Same for the photograph: never overwrite one they have put there.
        tileUrl: brand.tileUrl ?? PHOTO(photo),
      },
    });
    console.log(
      `${String(n + 1).padStart(2)}. ${brand.name.padEnd(16)} ` +
        `mark: ${brand.logoUrl ?? logoUrl ? "yes" : "falls back to its name"}`
    );
    n++;
  }

  console.log(`\n${cleared.count} taken out, ${n} put in.`);
  await db.$disconnect();
})();
