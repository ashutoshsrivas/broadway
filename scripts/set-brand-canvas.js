#!/usr/bin/env node
/**
 * Gives six houses their own canvas and accent, read off each one's own
 * shop pages.
 *
 * Only two values per house, because those are the only two the page takes:
 * everything else -- body ink, muted ink, rule colour -- is derived from the
 * canvas in lib/brand-theme, so a house cannot print itself unreadable.
 *
 * These are colour values and a light/dark character, not anyone's layout or
 * artwork. The pages keep Broadway's own structure, type and image ratios.
 *
 * Two things worth recording, because both were nearly got wrong:
 *
 *  - Counting how often a colour appears finds the wrong colour. Dita came
 *    back blue and John Dalia burgundy; weighted by painted area instead,
 *    Dita has no saturated colour at all (the blue was a link underline) and
 *    John Dalia's pair turned out to be a Bootstrap error-alert box. Both
 *    houses are monochrome. Akoni's green and Maybach's gold survived the
 *    same test -- Akoni across a very large area, Maybach as type and rules,
 *    which is how this site uses an accent anyway.
 *
 *  - Gast is deliberately absent. Its shop answered with a Cloudflare
 *    challenge, so there is no reading to apply and a guess would be worse
 *    than the value already there.
 *
 * Safe to run more than once. Run with: node scripts/set-brand-canvas.js
 */
const { PrismaClient } = require("@prisma/client");

const CANVAS = [
  { slug: "akoni",      surfaceHex: "#FFFFFF", accentHex: "#00301C", note: "white; deep green" },
  { slug: "john-dalia", surfaceHex: "#FCFBF9", accentHex: "#141414", note: "warm off-white; monochrome" },
  { slug: "akila",      surfaceHex: "#EFEFEF", accentHex: "#1C1C1C", note: "grey; monochrome" },
  { slug: "dita",       surfaceHex: "#FFFFFF", accentHex: "#1A1A1A", note: "white; monochrome" },
  { slug: "maybach",    surfaceHex: "#FFFFFF", accentHex: "#BA9F79", note: "white; champagne gold" },
  { slug: "capote",     surfaceHex: "#E6E4DA", accentHex: "#141414", note: "warm stone; black type" },
];

(async () => {
  const db = new PrismaClient();
  try {
    for (const b of CANVAS) {
      const r = await db.brand.updateMany({
        where: { slug: b.slug },
        data: { surfaceHex: b.surfaceHex, accentHex: b.accentHex },
      });
      console.log(
        `  ${b.slug.padEnd(12)} ${r.count ? "set " : "no such brand "}` +
          `${b.surfaceHex} / ${b.accentHex}  — ${b.note}`
      );
    }
    const gast = await db.brand.findFirst({ where: { slug: "gast" }, select: { surfaceHex: true, accentHex: true } });
    if (gast) {
      console.log(`  ${"gast".padEnd(12)} left alone: ${gast.surfaceHex ?? "—"} / ${gast.accentHex ?? "—"} (site blocked automated reading)`);
    }
  } finally {
    await db.$disconnect();
  }
})();
