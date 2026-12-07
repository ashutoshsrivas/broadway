/** Fallback used when the shop has not set a number in the admin panel. */
const DEFAULT_NUMBER = "919810012345";

/**
 * A wa.me link with the enquiry already written.
 *
 * Used by brands we list but do not stock: rather than a dead tile or a page
 * with nothing on it, the shopper is handed straight to someone who can tell
 * them whether we can order it in.
 */
export function brandEnquiryLink(brandName: string, number?: string | null): string {
  const text = `Hi Broadway Opticians — do you carry ${brandName}? I'd like to enquire about their frames.`;
  return waLink(text, number);
}

/**
 * An enquiry about one frame, with the frame's own page address in it.
 *
 * The shop was previously handed "do you carry Gucci GG1234?" and nothing
 * else: no colour, no link, no way to see which of forty Gucci frames was
 * meant without asking. The message now names the colourway the shopper was
 * looking at and carries the URL, so whoever picks up the phone can open
 * exactly what the customer has on their screen.
 *
 * `url` is optional and simply left out when it is not known — a broken or
 * half-built address in the message would be worse than none.
 */
export function productEnquiryLink(
  product: {
    name: string;
    brandName?: string | null;
    colour?: string | null;
    url?: string | null;
  },
  number?: string | null
): string {
  const title = [product.brandName, product.name].filter(Boolean).join(" ");
  const lines = [
    "Hi Broadway Opticians — I'd like to ask about this frame:",
    "",
    product.colour ? `${title} — ${product.colour}` : title,
  ];
  if (product.url) lines.push(product.url);
  lines.push("", "Could you tell me about availability and price?");
  return waLink(lines.join("\n"), number);
}

/** wa.me wants digits only — no +, spaces or dashes. */
function waLink(text: string, number?: string | null): string {
  const digits = (number || DEFAULT_NUMBER).replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
