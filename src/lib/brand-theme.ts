import type { CSSProperties } from "react";

/**
 * A house's page, in the house's own colours.
 *
 * The shop picks two colours per brand in the admin — the signature colour
 * and the canvas its own website sits on — and everything else here is worked
 * out rather than configured. That is deliberate. A non-technical shop can
 * reliably say "Tom Ford is black" and "Gucci's green is this one"; asking it
 * to also choose a body-text colour that stays legible on each is how a brand
 * page ends up with grey-on-grey nobody can read. So the text colour is
 * derived from the canvas, and an accent that would disappear against that
 * canvas is quietly set aside in favour of one that won't.
 */

type Rgb = [number, number, number];

function parseHex(hex?: string | null): Rgb | null {
  const value = hex?.trim();
  if (!value) return null;

  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (!match) return null;

  let body = match[1];
  // "#abc" is the same colour as "#aabbcc".
  if (body.length === 3) body = body.split("").map((c) => c + c).join("");

  return [
    parseInt(body.slice(0, 2), 16),
    parseInt(body.slice(2, 4), 16),
    parseInt(body.slice(4, 6), 16),
  ];
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
function luminance([r, g, b]: Rgb): number {
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio between two colours, 1 (identical) to 21 (black on white). */
function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The shop's own palette, for anything a brand has not themed. */
const PAPER = "#F7F3EC";
const INK = "#2A1F17";

/**
 * Whether a patch of a house's own colour should carry light type and a mark
 * knocked out to white, rather than dark type and the mark as drawn.
 *
 * Measured rather than guessed at a brightness threshold, because the colours
 * that matter here are the middling ones. Chloé's tan and Maybach's champagne
 * are neither light nor dark, and a threshold has to put them on one side or
 * the other; comparing both candidates says plainly that dark type on tan is
 * three times more readable than white, which is the answer anyone looking at
 * it would give. Tom Ford's black still comes back white, as it must.
 */
export function prefersLightInk(hex?: string | null): boolean {
  const rgb = parseHex(hex);
  // No colour means the patch is painted in our own ink, which is dark.
  if (!rgb) return true;
  return contrast(rgb, parseHex(PAPER)!) >= contrast(rgb, parseHex(INK)!);
}

export type BrandTheme = {
  /** Hang this on the page root; everything below reads the custom properties. */
  style: CSSProperties;
  /** True when the house's canvas needs light text on it. */
  onDark: boolean;
  /** Whether the shop has themed this house at all. */
  themed: boolean;
};

export function brandTheme(brand: {
  accentHex?: string | null;
  surfaceHex?: string | null;
}): BrandTheme {
  const surface = parseHex(brand.surfaceHex);
  const accent = parseHex(brand.accentHex);

  const surfaceCss = brand.surfaceHex?.trim() || PAPER;
  const onDark = surface ? luminance(surface) < 0.4 : false;

  // Text is derived, never chosen. Near-white on a dark canvas, the house ink
  // on a light one — and the muted tone is the same colour at reduced alpha
  // rather than a third decision.
  const ink = onDark ? PAPER : INK;

  // An accent has to survive its own background. A house whose signature
  // colour is nearly its canvas colour — black on black, cream on cream —
  // would otherwise print invisible headings, so it falls back to the ink.
  const accentReadable =
    accent && surface ? contrast(accent, surface) >= 2.2 : Boolean(accent);
  const accentCss = accentReadable && brand.accentHex ? brand.accentHex.trim() : ink;

  return {
    onDark,
    themed: Boolean(surface || accent),
    style: {
      ["--brand" as string]: accentCss,
      ["--brand-surface" as string]: surfaceCss,
      ["--brand-ink" as string]: ink,
      // Body copy, a step back from the headings but on the same hue.
      ["--brand-ink-soft" as string]: onDark ? "rgba(247,243,236,0.72)" : "rgba(42,31,23,0.72)",
      ["--brand-rule" as string]: onDark ? "rgba(247,243,236,0.18)" : "rgba(42,31,23,0.14)",
    },
  };
}
