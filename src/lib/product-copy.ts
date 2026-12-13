import { SETTING_KEYS, type SettingKey } from "@/lib/settings";

export type ProductBlock = { title: string; body: string; isPlaceholder: boolean };

/**
 * The standing blocks every product page carries — authenticity, warranty,
 * care, shipping and after-sales.
 *
 * Written once here rather than per product: these are promises the shop makes
 * about everything it sells, and keeping them on the product would mean
 * editing four hundred of them to change a returns window. The shop can still
 * override any of them from the admin, and nothing below is reached once it
 * has — these are the words every visitor reads until someone decides
 * otherwise.
 *
 * Deliberately short on hard numbers. The free-shipping threshold is an admin
 * setting and the returns terms have a page of their own; repeating the
 * figures here would make this the fifth place they live and the first to go
 * stale. Where a number matters, it points at the page that owns it.
 */
const DEFAULTS: Record<string, { title: string; body: string }> = {
  [SETTING_KEYS.productAuthenticity]: {
    title: "Authenticity & Warranty Information",
    body: `Every frame on our shelves comes directly from the house that made it or from its authorised distributor in India. There is no other route into this shop, and no doubt about what you are buying.

Each piece carries a warranty of at least a year against manufacturing defects — a hinge that fails, a coating that lifts, a joint that was never true. Accidental damage and ordinary wear fall outside it, as they do everywhere.

If something does go wrong, bring the frame and your invoice in. Where the piece is still available we replace it; where it is not, we issue a credit note for what you paid. Either way it is settled here, by us, rather than left to you and a service desk you have never met.`,
  },
  [SETTING_KEYS.productCare]: {
    title: "Product Care",
    body: `Cleaning

1. Use the microfibre cloth that came in the case. A shirt tail or a paper towel drags grit across the lens and leaves fine scratches that never polish out.
2. If the lenses are properly dirty, rinse them under lukewarm water first so the grit is carried away rather than ground in, then dry them with the cloth.
3. Use a cleaning solution made for eyewear. Household sprays, alcohol and washing-up liquid strip the coating off a lens and dull the finish on a frame.

Handling

1. Take them off with both hands. One-handed removal is what pulls a front out of true, and it happens slowly enough that you never notice until the fit has gone.
2. Never set them down lenses-first.
3. Keep them in their case whenever they are not on your face — not loose in a pocket, not loose in a bag.

Protecting

1. Keep them out of the heat. A parked car on a bright day will warp an acetate front and lift a coating, and neither is repairable.
2. Keep hairspray, perfume and cleaning sprays away from the lenses and the frame.

Maintenance

1. Check the screws at the hinges now and then and tighten any that have worked loose. A loose hinge wears unevenly, and by the time it is obvious the damage is done.
2. Bring them in once a year for a proper clean and a re-fit — or any time they feel crooked.

Looked after this way, a good frame stays a good frame for years rather than seasons.`,
  },
  [SETTING_KEYS.productShipping]: {
    title: "Shipping & Returns Policy",
    body: `Standard delivery is free, anywhere in India, whatever the order comes to. Express is ₹500. Orders reach you within seven days; national holidays, weather and the occasional emergency are the exceptions, and we will tell you when one of them applies to yours rather than leave you wondering.

Once a parcel leaves us it stays our responsibility. If it is late, lost or damaged on the way, raise it with us and we deal with the carrier ourselves. Orders going abroad may attract customs duty on arrival, which the destination country sets and which is not included in what you pay here.

Sunglasses and frames can be exchanged within seven days of delivery, unworn and returned with their tags and original packaging. Where you would rather not exchange, we issue a credit note for the full value of the order.

Lenses cut to your own prescription cannot be exchanged — they are made for one pair of eyes. It is why we would rather you came in and tried the frame first, or let us bring it to you.`,
  },
  [SETTING_KEYS.productAfterSales]: {
    title: "After-Sales Service",
    body: `Our opticians handle repairs and adjustments at the counter, free of charge, at any Broadway Opticians shop — whether or not the frame came from us.

Anything we can do ourselves costs nothing and usually takes minutes: straightening a front, replacing nose pads, tightening a hinge, an ultrasonic clean. Where a repair needs the manufacturer, we handle the correspondence and keep the cost to you as low as it can be kept.

Bring it in whenever it stops sitting right. A frame that sits badly is the commonest reason people give up on glasses they spent a great deal on.`,
  },
};

export function productBlocks(
  settings: Partial<Record<SettingKey, string>>
): ProductBlock[] {
  return Object.entries(DEFAULTS).map(([key, fallback]) => {
    const written = settings[key as SettingKey]?.trim();
    return {
      title: fallback.title,
      body: written || fallback.body,
      isPlaceholder: !written,
    };
  });
}

export const PRODUCT_BLOCK_KEYS = Object.keys(DEFAULTS) as SettingKey[];
export const PRODUCT_BLOCK_TITLES = Object.fromEntries(
  Object.entries(DEFAULTS).map(([key, v]) => [key, v.title])
) as Record<string, string>;
