/**
 * Standard delivery is free, anywhere in India, on any order. Express is a
 * flat charge on top.
 *
 * It used to be free only above two thousand rupees, with ninety-nine below
 * it. The shop dropped the threshold: the trust boxes already promised "free
 * shipping on every order", and a till that charged ninety-nine on a small
 * order made a liar of them.
 *
 * The threshold constant is kept at zero rather than deleted. Every order is
 * at or above zero, so the rule below reads the same as it always did and
 * the arithmetic has one shape instead of two -- and a shop that wants a
 * threshold again changes this number and nothing else.
 */
export const FREE_SHIPPING_ABOVE = 0;
export const SHIPPING_FLAT_RATE = 99;

/** What express costs on top of whatever standard would have been. */
export const EXPRESS_SURCHARGE = 500;

export const SHIPPING_METHODS = ["STANDARD", "EXPRESS"] as const;
export type ShippingMethod = (typeof SHIPPING_METHODS)[number];

export const SHIPPING_COPY: Record<
  ShippingMethod,
  { label: string; days: string; note: string }
> = {
  STANDARD: {
    label: "Standard",
    days: "5–7 working days",
    note: "Free, anywhere in India",
  },
  EXPRESS: {
    label: "Express",
    days: "2–3 working days",
    note: `₹${EXPRESS_SURCHARGE} on top of standard`,
  },
};

/** Narrow whatever arrived on the wire to a method we actually offer. */
export function asShippingMethod(value: unknown): ShippingMethod {
  return value === "EXPRESS" ? "EXPRESS" : "STANDARD";
}

/**
 * What to charge for delivery.
 *
 * Express is a surcharge on the standard cost rather than a price of its own.
 * With standard free that makes express a flat ₹500, which is exactly what
 * "express shipping will be 500 rupees extra" was always meant to mean.
 */
export function shippingFor(subtotal: number, method: ShippingMethod = "STANDARD"): number {
  const base = subtotal >= FREE_SHIPPING_ABOVE || subtotal === 0 ? 0 : SHIPPING_FLAT_RATE;
  if (subtotal === 0) return 0;
  return method === "EXPRESS" ? base + EXPRESS_SURCHARGE : base;
}
