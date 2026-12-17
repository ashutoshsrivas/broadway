/**
 * The written pages for four houses: Cartier, Jacques Marie Mage,
 * Chrome Hearts and Dior.
 *
 * Each house gets two pieces of copy, both of which the brand page already
 * renders and both of which stay editable under Categories & Brands:
 *
 *   description — the short centred paragraph under the cover
 *   story       — the long read beside the photograph, blank line per para
 *
 * This is the shop's opening draft, not a fixture. It refuses to overwrite a
 * house that already has copy, so a line reworded in the admin survives the
 * script being run again; pass --force to replace what is there.
 *
 *   node scripts/set-house-stories.js
 *   node scripts/set-house-stories.js --force
 *
 * Everything said here about a house is either a matter of public record or
 * a statement about how Broadway itself works, and nothing claims a
 * particular frame is on the shelf — what is in stock changes weekly and
 * belongs in the catalogue, not in a paragraph nobody will remember to edit.
 */
const { PrismaClient } = require("@prisma/client");

const HOUSES = [
  {
    name: "Cartier",
    description:
      "Cartier has made jewellery in Paris since 1847, and the eyewear is built the way the jewellery is. Polished metal and unvarnished buffalo horn, panther heads at the hinge, the screw motif carried across from the Santos watch — frames meant to be kept and re-polished rather than replaced.",
    story: [
      "Louis-François Cartier took over his master's workshop in Paris in 1847. The house made its name in jewellery and then in watches, and when it came to eyewear in the 1980s it borrowed from both rather than from fashion — which is why a pair of Cartier frames reads as a piece of hardware first and an accessory second.",
      "The signatures are easy to find once you know them. Screws set along the brow bar, the bridge and the hinges, taken from the Santos. Sculpted panther heads where the temples meet the front. The fluted godron motif on the Première line, carried over from the first frames of the eighties. And the horn: unvarnished buffalo horn, warm against the temple, which can be re-polished years later instead of being written off.",
      "Not everything Cartier makes reaches a page like this one, and the metals and horn come in combinations that change through the year. If you have a reference number, a photograph or simply a shape in mind, send it to us and we will tell you plainly what is with us, what we can get, and how long it is likely to take.",
      "Come and try them on the Mall. There is no charge for an eye test, a lens consultation or a fitting, and a Cartier frame in particular is worth judging by how it sits rather than by how it photographs — the weight of horn and metal is the whole point of it. Every piece we sell is the house's own.",
    ].join("\n\n"),
  },

  {
    name: "Jacques Marie Mage",
    description:
      "Jérôme Mage started Jacques Marie Mage in Los Angeles in 2014 to make eyewear in deliberately small numbers. Each design is a limited run, individually numbered and engraved, made in Japan and Italy, and sold with a letterpress card carrying its number.",
    story: [
      "Jacques Marie Mage is barely a decade old and is already the most collected name in modern eyewear. Jérôme Mage founded it in Los Angeles in 2014 after years designing frames for other people, on a simple and slightly uncommercial premise: make very few of each thing, and make them properly.",
      "A design is released as a numbered edition — a few hundred pairs, often fewer — and when the run is gone it does not come back. The frames are cut from heavy Japanese acetate or worked in titanium, finished in Japan and Italy, and each pair is engraved with its own number and packed with a letterpress card recording the edition. The house names editions after people it admires and has worked with figures from Dennis Hopper to Ayrton Senna.",
      "That way of making things changes how you buy one. There is no reordering a sold-out edition, and the piece you are looking at today may not be available next season at any price. If there is a model you have your eye on, tell us early — send the name or a photograph — and we will tell you honestly whether it can still be had.",
      "We would rather you tried a pair than took our word for it. These are substantial frames and they suit some faces and not others. Walk in on the Mall any day of the week; the eye test, the lens advice and the fitting cost nothing, and prescription lenses can be fitted to the optical frames.",
    ].join("\n\n"),
  },

  {
    name: "Chrome Hearts",
    description:
      "Chrome Hearts began in Los Angeles in 1988 as a workshop for leather and sterling silver, and the eyewear is still exactly that: silver crosses, daggers and fleurs worked into temples and hinges, on frames made in Japan.",
    story: [
      "Richard Stark and his partners started Chrome Hearts in Los Angeles in 1988, making leather for people in the music business and silver jewellery alongside it. The house has stayed family-run and has never advertised, which is most of why it is wanted.",
      "Eyewear came in the early nineties and is made in Japan, while most of the rest is still made in Hollywood. What arrives on a frame is the jeweller's work rather than a logo: sterling silver temple tips and hinge plates, the cross, the dagger and the fleur-de-lis cut into the metal, and a weight in the hand that tells you what it is before you have read the name. Models are made in small numbers and the naming is the house's own joke, which is part of the pleasure of it.",
      "Chrome Hearts is not a house you browse through a catalogue. Pieces come and go, and what is here this month may not be here the next. Send us a model name, a photograph or a description of what you are after, and we will come back to you with what we have and what is possible.",
      "If you can get to Mussoorie, see them in person. Silver sits differently on different faces, the temples are heavier than they look, and an hour on the Mall will settle it faster than any number of photographs. The eye test, lens consultation and fitting are complimentary, and every piece we sell is authentic.",
    ].join("\n\n"),
  },

  {
    name: "Dior",
    description:
      "Christian Dior opened his house at 30 Avenue Montaigne in Paris in 1946. The eyewear carries the same signatures the clothes do — the CD monogram worked into the hinge as a working part, the 30 Montaigne line named for the address — and is made in Italy.",
    story: [
      "Christian Dior showed his first collection in Paris in 1947, a year after opening at 30 Avenue Montaigne, and changed what women wore for a decade. Nearly eighty years on, the address is still the house's shorthand for itself, and the eyewear is named for it.",
      "Dior frames are made in Italy and are precise rather than loud. The CD monogram appears as the hinge itself — a working part, not a badge stuck on the temple — and the temples carry the monogram openwork on several of the 30 Montaigne models. Acetate fronts, metal detailing, full UVA and UVB protection on the sunglasses as a matter of course.",
      "The collection is wide and it moves with the seasons, so this page will never hold all of it. Tell us the shape you are after, the colour, or the model code if you have one, and we will tell you what is on the shelf here and what can be brought in for you.",
      "Everything is better decided in person. Walk in on the Mall any day between half past ten and nine; the eye test, the lens consultation and the fitting are complimentary, prescription lenses can be fitted to the optical frames, and every piece we sell is the house's own.",
    ].join("\n\n"),
  },
];

const key = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

async function main() {
  const force = process.argv.includes("--force");
  const db = new PrismaClient();

  try {
    const brands = await db.brand.findMany({
      select: { id: true, name: true, slug: true, description: true, story: true },
    });
    const missing = [];
    let written = 0;
    let kept = 0;

    for (const house of HOUSES) {
      const wanted = key(house.name);
      const hit =
        brands.find((b) => key(b.name) === wanted) ??
        brands.find((b) => key(b.name).startsWith(wanted) || wanted.startsWith(key(b.name)));

      if (!hit) {
        missing.push(house.name);
        continue;
      }

      const data = {};
      if (force || !hit.description?.trim()) data.description = house.description;
      if (force || !hit.story?.trim()) data.story = house.story;

      if (Object.keys(data).length === 0) {
        console.log(`· ${house.name} → ${hit.slug} already written, left alone`);
        kept += 1;
        continue;
      }

      await db.brand.update({ where: { id: hit.id }, data });
      console.log(`✓ ${house.name} → ${hit.slug} (${Object.keys(data).join(", ")})`);
      written += 1;
    }

    if (missing.length) {
      console.log(`\nNot in the database, so not written: ${missing.join(", ")}`);
      console.log("Add them under Categories & Brands and run this again.");
    }

    console.log(`\n${written} written, ${kept} left as they were.`);
    if (kept && !force) console.log("Pass --force to replace copy that is already there.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
