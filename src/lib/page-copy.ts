import type { SettingKey } from "@/lib/settings";

/**
 * The wording that used to be typed into components, gathered into one place
 * the shop can edit.
 *
 * One registry drives both halves: the admin screen renders its fields from
 * this list, and the storefront reads its values through `pageCopy`. Adding
 * something editable is therefore one entry here, not a form field in one
 * file and a lookup in another that drift apart.
 *
 * Every default below is the exact text the site shows today. An unset field
 * falls back to it, so until somebody edits something the pages render byte
 * for byte as they did before any of this existed -- which is the whole point
 * of doing it this way rather than copying the words into the database and
 * hoping the copy was faithful.
 *
 * Terms and Privacy are deliberately absent. They are legal text, they change
 * rarely, and a stray edit there is a liability rather than a typo.
 */

export type CopyField = {
  key: string;
  label: string;
  hint?: string;
  /**
   * A one-line input, a box for something with paragraphs, or a picture with
   * an upload button. An image field's value is the address of the file; its
   * default is the stock photograph the site shipped with.
   */
  type: "line" | "text" | "image";
  default: string;
};

export type CopyGroup = {
  id: string;
  title: string;
  /** Where on the site this appears, in the shop's own terms. */
  where: string;
  fields: CopyField[];
};

export const COPY_GROUPS: CopyGroup[] = [
  {
    id: "home-hero",
    title: "Homepage — opening banner",
    where: "The top of the homepage, when the hero style is set to the plain banner rather than the lookbook or slider.",
    fields: [
      { key: "copy.home.hero.eyebrow", label: "Small line above", type: "line", default: "Est. 1960 · Mussoorie" },
      { key: "copy.home.hero.headingTop", label: "Heading, first line", type: "line", default: "See, and" },
      { key: "copy.home.hero.headingEm", label: "Heading, second line", hint: "Shown in the gold italic.", type: "line", default: "seen." },
      {
        key: "copy.home.hero.image",
        label: "Photograph",
        hint: "The portrait on the right of the banner. Upright pictures suit this slot.",
        type: "image",
        default: "https://images.unsplash.com/photo-1605813808456-26c16c0dfb77?w=1200&q=80&auto=format&fit=crop",
      },
      {
        key: "copy.home.hero.alt",
        label: "Describing the photograph",
        hint: "Read aloud to people who cannot see it, and shown if the picture fails to load.",
        type: "line",
        default: "A model wearing oversized cat-eye sunglasses",
      },
      {
        key: "copy.home.hero.body",
        label: "Paragraph",
        type: "text",
        default:
          "Eyewear from the houses that define it, kept in a shop on the Mall since 1960. Browse them here, then let an optician fit the one you choose to your face.",
      },
    ],
  },
  {
    id: "home-legacy",
    title: "Homepage — the dark green band",
    where: "The full-width green section partway down the homepage, with the four figures.",
    fields: [
      { key: "copy.home.legacy.eyebrow", label: "Small line above", type: "line", default: "Our Legacy" },
      { key: "copy.home.legacy.headingTop", label: "Heading, first line", type: "line", default: "On the Mall" },
      { key: "copy.home.legacy.headingEm", label: "Heading, second line", hint: "Shown in the pale gold italic.", type: "line", default: "since 1960." },
      {
        key: "copy.home.legacy.body",
        label: "Paragraph",
        type: "text",
        default:
          "Broadway has stood on the Mall at Mussoorie since 1960. One shop, not a chain, and there is no plan for a second. The shelves have changed more than the work has: they now hold houses you would otherwise go down to a city to try on. The fitting has not changed at all. An optician measures your face, and nothing is sold before that happens.",
      },
      {
        key: "copy.home.legacy.figures",
        label: "The four figures",
        hint: "One per line, as  figure | wording underneath. Leave the years figure as the word YEARS and it counts from 1960 on its own, so it never goes stale.",
        type: "text",
        default: "1960 | The year we opened\nYEARS | Years in the trade\n60+ | Houses on the shelves\n1 | Shop, and only one",
      },
      {
        key: "copy.home.legacy.image",
        label: "Photograph",
        hint: "Sits beside the writing in the green band. A landscape picture suits this slot.",
        type: "image",
        default: "https://images.unsplash.com/photo-1517948430535-1e2469d314fe?w=1200&q=80&auto=format&fit=crop",
      },
      {
        key: "copy.home.legacy.alt",
        label: "Describing the photograph",
        type: "line",
        default: "A pair of eyeglasses held up against an optician's eye chart",
      },
      { key: "copy.home.legacy.linkLabel", label: "Link at the bottom", type: "line", default: "Read our story →" },
    ],
  },
  {
    id: "about",
    title: "About — our story",
    where: "The Our Story page, reached from the footer and from the green band's link.",
    fields: [
      { key: "copy.about.eyebrow", label: "Small line above the title", type: "line", default: "About Us" },
      { key: "copy.about.titleTop", label: "Title, plain part", type: "line", default: "On the Mall since" },
      { key: "copy.about.titleEm", label: "Title, italic part", type: "line", default: "1960." },
      {
        key: "copy.about.blurb",
        label: "Line under the title",
        type: "text",
        default:
          "A niche eyewear boutique in the serene foothills of the Himalayas, at Mussoorie \u2014 the Queen of Hills.",
      },
      {
        key: "copy.about.story",
        label: "The main paragraph",
        hint: "The shop's own account of itself, under the photograph. Blank lines start a new paragraph.",
        type: "text",
        default:
          "Founded in the year 1960, Broadway Opticians is a niche eyewear boutique, nestled in the serene foothills of the Himalayas, Mussoorie, which is often referred to as the \u2018Queen of Hills\u2019. We have established ourselves as a leading provider of high-quality eyewear and eye care services. With over six decades of experience, we have developed a loyal customer base and have become one of the most recognised eyewear stores in the nation. Broadway Opticians was started as a store for prescription glasses and daily wear sunglasses and has now expanded its offerings to include almost all of the leading designer brands from around the world.",
      },
      {
        key: "copy.about.quote",
        label: "The quotation",
        hint: "Set large and in italic across the page. Leave empty to drop the block entirely.",
        type: "text",
        default:
          "Exceed your customer\u2019s expectations. If you do so, they\u2019ll come back over and over. Give them what they want \u2014 and a little more.",
      },
      {
        key: "copy.about.quoteBy",
        label: "Who said it",
        type: "line",
        default: "Sam Walton",
      },
      {
        key: "copy.about.missionHeading",
        label: "Mission \u2014 heading",
        type: "line",
        default: "Our Mission",
      },
      {
        key: "copy.about.missionBody",
        label: "Mission \u2014 paragraph",
        type: "text",
        default:
          "Our commitment to customer care is at the core of our success. We go above and beyond to ensure that every customer receives the best possible service. The team at Broadway Opticians is passionate about delivering high-quality eyewear, and their expertise is backed by top-class technological advancements.",
      },
      {
        key: "copy.about.chapters",
        label: "Extra blocks (optional)",
        hint: "Empty, and the row does not appear at all. One block per paragraph, separated by a blank line, as  kicker | heading | the writing. The kicker is the gold word or year on top.",
        type: "text",
        default: "",
      },
      {
        key: "copy.about.image",
        label: "Wide photograph",
        hint: "The banner across the top of the story, under the title. Very wide and short.",
        type: "image",
        default: "https://images.unsplash.com/photo-1534078477103-9f6a18b3a5e2?w=1800&q=80&auto=format&fit=crop",
      },
      {
        key: "copy.about.imageAlt",
        label: "Describing the photograph",
        type: "line",
        default: "A wall of eyewear frames in the Broadway Opticians showroom",
      },
      { key: "copy.about.closingLabel", label: "Closing block — small line", type: "line", default: "Come and See" },
      { key: "copy.about.closingHeadingTop", label: "Closing block — heading, plain part", type: "line", default: "The fitting is the" },
      { key: "copy.about.closingHeadingEm", label: "Closing block — heading, italic part", type: "line", default: "whole thing" },
      {
        key: "copy.about.closingBody",
        label: "Closing block — paragraph",
        type: "text",
        default:
          "Book a complimentary eye test at the shop and let an optician measure what a website never can.",
      },
    ],
  },
  {
    id: "headers",
    title: "Page headings",
    where: "The eyebrow, title and line underneath at the top of these pages.",
    fields: [
      { key: "copy.stores.eyebrow", label: "Find the Store — small line", type: "line", default: "Find the Store" },
      { key: "copy.stores.titleTop", label: "Find the Store — title, plain part", type: "line", default: "On the Mall at" },
      { key: "copy.stores.titleEm", label: "Find the Store — title, italic part", type: "line", default: "Mussoorie." },
      {
        key: "copy.stores.blurb",
        label: "Find the Store — line underneath",
        type: "text",
        default:
          "A complimentary eye test, lens consultation and frame fitting — walk in, or call ahead and we'll keep a slot.",
      },
      { key: "copy.brands.eyebrow", label: "Shop by Brand — small line", type: "line", default: "Shop by Brand" },
      { key: "copy.brands.title", label: "Shop by Brand — title", type: "line", default: "Every house we carry." },
      {
        key: "copy.brands.blurb",
        label: "Shop by Brand — line underneath",
        type: "text",
        default:
          "Listed A to Z. Every house has a page of its own, and a WhatsApp enquiry on it — tell us the shape, the colour or a model number and we will come straight back to you.",
      },
      { key: "copy.contact.eyebrow", label: "Contact — small line", type: "line", default: "Contact Us" },
      { key: "copy.contact.titleTop", label: "Contact — title, plain part", type: "line", default: "Talk to an" },
      { key: "copy.contact.titleEm", label: "Contact — title, italic part", type: "line", default: "optician." },
      {
        key: "copy.contact.blurb",
        label: "Contact — line underneath",
        type: "text",
        default:
          "Questions about a prescription, a frame fit, or an order already on its way — reach us however suits you.",
      },
    ],
  },
  {
    id: "returns",
    title: "Returns & Exchange — heading",
    where: "The top of the Returns page. The terms themselves are further down that page and are not edited here.",
    fields: [
      { key: "copy.returns.eyebrow", label: "Small line", type: "line", default: "Returns & Exchange" },
      { key: "copy.returns.title", label: "Title", type: "line", default: "If it isn't right, send it back" },
      {
        key: "copy.returns.blurb",
        label: "Line underneath",
        type: "text",
        default: "Fourteen days to exchange unworn eyewear, and a free re-fit at any store for as long as you own them.",
      },
    ],
  },
  {
    id: "giftcards",
    title: "Gift Cards — heading",
    where: "The top of the Gift Cards page.",
    fields: [
      { key: "copy.giftcards.eyebrow", label: "Small line", type: "line", default: "Gift Cards" },
      { key: "copy.giftcards.title", label: "Title", type: "line", default: "Let them choose the frame." },
      {
        key: "copy.giftcards.blurb",
        label: "Line underneath",
        type: "text",
        default:
          "The one present nobody has to pretend to like. Any amount, spendable on anything we sell.",
      },
    ],
  },
];

/** Every key this file owns, for the settings whitelist. */
export const COPY_KEYS: string[] = COPY_GROUPS.flatMap((g) => g.fields.map((f) => f.key));

const DEFAULTS: Record<string, string> = Object.fromEntries(
  COPY_GROUPS.flatMap((g) => g.fields.map((f) => [f.key, f.default]))
);

export type CopyReader = (key: string) => string;

/**
 * Resolve a copy key against what the shop has written, falling back to the
 * wording shipped with the site. Trimmed, because a field emptied in the admin
 * means "put the original back" rather than "show nothing" -- an accidentally
 * cleared heading should not leave a blank page.
 */
export function pageCopy(settings: Partial<Record<SettingKey, string>>): CopyReader {
  return (key: string) => {
    const written = (settings as Record<string, string | undefined>)[key]?.trim();
    return written || DEFAULTS[key] || "";
  };
}

/** `figure | label` per line, for the green band's four statistics. */
export function parseFigures(raw: string, openedYear = 1960) {
  return raw
    .split("\n")
    .map((line) => line.split("|").map((p) => p.trim()))
    .filter((parts) => parts[0])
    .map(([figure, label]) => ({
      figure: figure === "YEARS" ? String(new Date().getFullYear() - openedYear) : figure,
      label: label ?? "",
    }));
}

/** `kicker | heading | body` per blank-line-separated block, for the story page. */
export function parseChapters(raw: string) {
  return raw
    .split(/\n{2,}/)
    .map((block) => block.split("|").map((p) => p.trim()))
    .filter((parts) => parts.length >= 2 && parts[0])
    .map(([kicker, title, body]) => ({ kicker, title: title ?? "", body: body ?? "" }));
}
