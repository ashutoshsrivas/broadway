/**
 * Puts the nine houses the shop named into the designer edit on the homepage.
 *
 * The band itself is driven by a tick per brand in the admin — this script
 * only sets the shop's opening choice, so the section is not empty the moment
 * it ships. Running it twice is harmless, and anything ticked by hand in the
 * admin afterwards is left alone: it only ever turns houses ON.
 *
 * Names are matched loosely on purpose. The shop writes "Tiffany & Co." and
 * "Chloe"; the database has whatever was typed when the brand was created,
 * which may be "Tiffany & Co" or "Chloé". Comparing on letters and digits
 * alone, accents folded, matches all of those and still cannot confuse two
 * different houses.
 */
const { PrismaClient } = require("@prisma/client");

const HOUSES = [
  "TAG Heuer",
  "Cutler & Gross",
  "Jacquemus",
  "Tiffany & Co.",
  "Chloe",
  "Loewe",
  "Roberto Cavalli",
  "Balenciaga",
  "Celine",
];

const key = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

async function main() {
  const db = new PrismaClient();
  try {
    const brands = await db.brand.findMany({ select: { id: true, name: true, slug: true } });
    const missing = [];

    for (const house of HOUSES) {
      const wanted = key(house);
      const hit =
        brands.find((b) => key(b.name) === wanted) ??
        // "Chloe" against "Chloe Eyewear", or "Tiffany & Co." against
        // "Tiffany & Co" — one is a prefix of the other either way round.
        brands.find((b) => key(b.name).startsWith(wanted) || wanted.startsWith(key(b.name)));

      if (!hit) {
        missing.push(house);
        continue;
      }

      await db.brand.update({ where: { id: hit.id }, data: { showInDesignerEdit: true } });
      console.log(`✓ ${house} → ${hit.slug}`);
    }

    if (missing.length) {
      console.log(`\nNot in the database, so not ticked: ${missing.join(", ")}`);
      console.log("Add them under Categories & Brands and run this again.");
    }

    const total = await db.brand.count({ where: { showInDesignerEdit: true } });
    console.log(`\n${total} houses in the designer edit.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
