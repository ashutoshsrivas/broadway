import { db } from "@/lib/db";
import { COPY_KEYS } from "@/lib/page-copy";
import { UI_KEYS } from "@/lib/ui-text.generated";

/**
 * Homepage settings, as a typed front door onto the StoreSetting table.
 *
 * Keys live here rather than being typed as strings at each call site, so a
 * rename is one edit and a typo is a compile error instead of a silently
 * missing section.
 */
export const SETTING_KEYS = {
  mustHaveProductId: "homepage.mustHave.productId",
  mustHaveHeading: "homepage.mustHave.heading",
  introducingBrandId: "homepage.introducing.brandId",
  introducingEyebrow: "homepage.introducing.eyebrow",
  instagramHandle: "homepage.instagram.handle",
  instagramUrl: "homepage.instagram.url",
  instagramHeading: "homepage.instagram.heading",
  whatsappNumber: "shop.whatsapp",
  /** What the floating Contact us pill writes into WhatsApp for the shopper. */
  whatsappGreeting: "shop.whatsappGreeting",
  editorialEveryRows: "shop.editorial.everyRows",
  exclusiveLabel: "exclusive.label",
  exclusiveTitle: "exclusive.title",
  exclusiveMessage: "exclusive.message",
  exclusiveCtaLabel: "exclusive.ctaLabel",
  exclusiveCtaHref: "exclusive.ctaHref",
  promoEnabled: "promo.enabled",
  promoPercent: "promo.percent",
  promoCode: "promo.code",
  promoHeading: "promo.heading",
  promoMessage: "promo.message",
  promoDelay: "promo.delaySeconds",

  // ── The hero ──
  /** "lookbook" — the index-and-watermark deck. "deck" — plain full-bleed. */
  heroStyle: "homepage.hero.style",
  /** The line above the whole deck, e.g. "The Lookbook · Six Houses". */
  heroEyebrow: "homepage.hero.eyebrow",

  // ── Homepage behaviour ──
  /** How long a frame stays in New on the Rack, in days. */
  newArrivalsDays: "homepage.newArrivals.days",
  /** How the New on the Rack brand tabs are labelled: "logo", "name" or "both". */
  newArrivalsTabs: "homepage.newArrivals.tabs",
  /** Heading over the row of brand logos under the must-have spotlight. */
  /** The "Houses We Carry" logo wall. Off unless the shop turns it on --
      which houses appear is set per brand, under Brands. */
  logoRowEnabled: "logoRow.enabled",
  logoRowHeading: "homepage.logoRow.heading",
  /** The designer edit under For Him / For Her — which houses appear is set
      per brand, under Brands, so the band switches itself off when none are
      ticked and needs no enable flag of its own. */
  designerEditEyebrow: "homepage.designerEdit.eyebrow",
  designerEditHeading: "homepage.designerEdit.heading",
  /** "hidden" — no category boxes at all. "hover" — revealed on hover. */
  categoryBoxesMode: "homepage.categoryBoxes.mode",
  /** How many products a homepage grid shows on a phone before "See more". */
  mobileGridCount: "homepage.mobileGridCount",

  // ── The marquee strip above the header ──
  announcementEnabled: "announcement.enabled",
  announcementNotices: "announcement.notices",

  // ── Broadway at Home (the at-home appointment service) ──
  homeServiceEnabled: "homeService.enabled",
  homeServiceEyebrow: "homeService.eyebrow",
  homeServiceHeading: "homeService.heading",
  homeServiceBlurb: "homeService.blurb",
  homeServiceCities: "homeService.cities",
  homeServiceImage: "homeService.imageUrl",
  homeServicePhone: "homeService.phone",
  homeServiceBody: "homeService.body",
  /** The hero photograph on the Broadway at Home page. */
  homeServiceHeroImage: "homeService.heroImageUrl",
  /** The number the Call and WhatsApp buttons use on that page. */
  homeServiceWhatsapp: "homeService.whatsapp",

  // ── Razorpay, set from the admin rather than the server's .env ──
  // The two secrets are stored encrypted; see lib/secret-box.ts. The key id
  // is not a secret -- it is handed to the shopper's browser to open the
  // checkout -- so it is stored plainly and may be shown on screen.
  razorpayKeyId: "payments.razorpay.keyId",
  razorpayKeySecret: "payments.razorpay.keySecret",
  razorpayWebhookSecret: "payments.razorpay.webhookSecret",

  // ── The collapsible blocks on every product page ──
  productAuthenticity: "product.authenticity",
  productCare: "product.care",
  productShipping: "product.shipping",
  productAfterSales: "product.afterSales",
  productAssistHeading: "product.assist.heading",
  productAssistNote: "product.assist.note",
  /** The line that replaced the lens chooser: how to get prescription lenses. */
  productPrescriptionNote: "product.prescriptionNote",

  /** Mix the shop grid so one house does not lead every page. */
  shopShuffle: "shop.shuffle",
  /** List every colourway as its own tile in the shop rather than one per frame. */
  shopSplitVariants: "shop.splitVariants",

  // ── Footer: the shop's own details ──
  footerBlurb: "footer.blurb",
  footerAddress: "footer.address",
  footerPhone: "footer.phone",
  footerEmail: "footer.email",
  footerHours: "footer.hours",
  footerMapsUrl: "footer.mapsUrl",
  footerInstagram: "footer.instagram",
  footerFacebook: "footer.facebook",
  /** The second number in the contact column. */
  footerPhoneAlt: "footer.phoneAlt",
  /** The About Us paragraphs in the footer. A blank line starts a new one. */
  footerAbout: "footer.about",

  // ── Festive trim ──
  // A seasonal layer over the house palette, off until the shop turns it on.
  // Kept as its own switch rather than a hard-coded December check, because a
  // shop decorates when it chooses to -- and takes it down the same way.
  christmasEnabled: "christmas.enabled",
  /** Falling snow over the page. Separate, because it is the divisive half. */
  christmasSnow: "christmas.snow",
  /** A festive line that leads the notice strip, e.g. "Season's greetings". */
  christmasGreeting: "christmas.greeting",
  /** Optional YYYY-MM-DD. The trim comes down by itself the day after. */
  christmasUntil: "christmas.until",
  /** The small surprises -- the hat on the wordmark, the holly, the flurry. */
  christmasEggs: "christmas.eggs",

  // ── Coming soon ──
  /** When on, visitors see the holding page instead of the shop. */
  comingSoonEnabled: "site.comingSoon",
  comingSoonHeading: "site.comingSoon.heading",
  comingSoonMessage: "site.comingSoon.message",
  /** Shown under the message, e.g. "Opening March 2027". Optional. */
  comingSoonNote: "site.comingSoon.note",

  // ── Shipping ──
  shippingRegular: "shipping.regular",
  shippingExpressCost: "shipping.expressCost",
  shippingExpressTime: "shipping.expressTime",
  shippingFreeAbove: "shipping.freeAbove",
} as const;

/**
 * Defaults, so a store with an empty settings table behaves the way the shop
 * asked for rather than the way the code happens to fall back.
 */
export const SETTING_DEFAULTS: Partial<Record<SettingKey, string>> = {
  "homepage.hero.style": "lookbook",
  "homepage.newArrivals.days": "15",
  "homepage.newArrivals.tabs": "logo",
  "homepage.categoryBoxes.mode": "hidden",
  "homepage.mobileGridCount": "6",
  "announcement.enabled": "1",
  "shop.shuffle": "1",
  // Snow is on by default so that turning the trim on gives the whole effect
  // at one click; it is the sub-switch, not a second decision to make.
  "christmas.snow": "1",
  "christmas.eggs": "1",
};

/** A whole number from settings, falling back to the default then to `or`. */
export function settingInt(
  settings: Partial<Record<SettingKey, string>>,
  key: SettingKey,
  or: number
): number {
  const raw = settings[key] ?? SETTING_DEFAULTS[key];
  const n = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : or;
}

/** A switch. Absent means "use the default", which may itself be on. */
export function settingOn(
  settings: Partial<Record<SettingKey, string>>,
  key: SettingKey
): boolean {
  const raw = settings[key] ?? SETTING_DEFAULTS[key];
  return raw === "1" || raw === "true";
}

export type SettingKey = (typeof SETTING_KEYS)[keyof typeof SETTING_KEYS];

/** Read every setting in one query, as a plain object. */
export async function getSettings(): Promise<Partial<Record<SettingKey, string>>> {
  const rows = await db.storeSetting.findMany();
  return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Partial<
    Record<SettingKey, string>
  >;
}

/** Upsert a batch. An empty value deletes the row, so "unset" is a real state. */
export async function putSettings(entries: Record<string, string>): Promise<void> {
  // The page-copy keys and the storefront's interface labels are generated
  // from registries rather than listed in SETTING_KEYS one by one, so they
  // are allowed through here too -- but only keys those registries actually
  // contain. Everything else is rejected, which is what stops a stray field,
  // or a hand-made request, writing junk rows nothing will ever read.
  const keys = [...(Object.values(SETTING_KEYS) as string[]), ...COPY_KEYS, ...UI_KEYS];

  await Promise.all(
    Object.entries(entries)
      .filter(([key]) => keys.includes(key))
      .map(([key, value]) =>
        value.trim()
          ? db.storeSetting.upsert({
              where: { key },
              update: { value: value.trim() },
              create: { key, value: value.trim() },
            })
          : db.storeSetting.deleteMany({ where: { key } })
      )
  );
}
