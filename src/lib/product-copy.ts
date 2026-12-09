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
    body: `Every frame we sell is bought directly from the house or its authorised Indian distributor. We do not deal in grey-market stock. What the house packed is what reaches you: the original case, the cloth, and the manufacturer's documentation where the brand supplies it.

Warranty terms belong to the house and differ between them. Most cover manufacturing defects — a hinge that fails, a coating that lifts — from the date of purchase. None cover accidental damage or ordinary wear. Whether a claim ends in a repair, a replacement or something else is the manufacturer's decision rather than ours.

Bring the frame and your invoice into the shop and we will file the claim and chase it for you. You should not have to argue with a service desk you have never met.`,
  },
  [SETTING_KEYS.productCare]: {
    title: "Product Care",
    body: `Cleaning

1. Use the microfibre cloth that came in the case. A shirt tail or a paper towel drags grit across the coating and leaves fine scratches that cannot be polished out.
2. If the lenses are properly dirty, rinse them under lukewarm water first so the grit is carried off rather than ground in, then dry them with the cloth.
3. Use a lens spray made for eyewear. Household cleaners, alcohol and washing-up liquid strip anti-reflective coatings.

Handling

1. Take the frame off with both hands. One-handed removal is what pulls a front out of true, and it happens slowly enough that you never notice.
2. Never set them down lenses-first.
3. Put them in the case when they are not on your face — not loose in a pocket, not loose in a bag.

Protecting

1. Keep them out of a parked car. Heat is what warps an acetate front and lifts a coating, and a dashboard in May will do both.
2. Keep hairspray, perfume and cleaning sprays off the lenses.

Maintenance

1. Check the screws now and then. A hinge left loose wears unevenly, and by the time it is obvious the damage is done.
2. Bring the frame in once a year — or whenever it feels crooked — for an ultrasonic clean and a re-fit. Both are free, for as long as you own it.`,
  },
  [SETTING_KEYS.productShipping]: {
    title: "Shipping & Returns Policy",
    body: `Ready-to-wear frames and sunglasses leave us in 1–2 working days. Anything that needs prescription lenses is cut to your power first and dispatches in 4–7 — we call to confirm the prescription before we start. After dispatch, reckon on 1–2 working days in Delhi NCR, 2–4 to the metros and 4–7 to the rest of India. A tracking link follows by SMS and email.

Unworn frames can be returned within 14 days, in their original packaging with the case and papers. If something arrives damaged or simply wrong, tell us within 48 hours with a photograph and we will replace it rather than put you through a process.

Approved refunds go back to the payment method you used, within 5–7 working days. Lenses cut to your prescription cannot be returned, which is why we would rather you came in and tried the frame first — or let us bring it to you.

Shipping charges, the free-delivery threshold and the full terms are on our Shipping and Returns pages.`,
  },
  [SETTING_KEYS.productAfterSales]: {
    title: "After-Sales Service",
    body: `Adjustment, nose-pad replacement, screw tightening and ultrasonic cleaning are done in the shop by our own opticians, free, for as long as you own the frame — and we will do them whether or not the frame came from us.

Anything that needs the manufacturer, such as a failed hinge under warranty, we coordinate for you and keep the cost down where we can.

Bring it in whenever it feels crooked. A frame that sits badly is the commonest reason people stop wearing glasses they spent a great deal on.`,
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
