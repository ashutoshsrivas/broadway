/**
 * Put a number into the form wa.me insists on: digits only, country code
 * included, no plus and no spaces.
 *
 * wa.me does not guess a country. Handed ten digits it opens a chat with
 * nobody, silently -- the page loads, the link looks fine, and the enquiry is
 * simply never sent. The shop had exactly this: "9999972580" saved in the
 * admin, so every brand and product enquiry button on the site was dead.
 *
 * Ten digits is a complete Indian number without its country code, mobile or
 * landline-with-STD alike, so 91 goes in front. A leading 0 is the domestic
 * trunk prefix and is dropped first. Anything already carrying a country code
 * is left exactly as it is, so a number saved as "+91 75977 72222" -- or one
 * day a number somewhere else entirely -- still works.
 */
export function waNumber(raw?: string | null): string {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return "";

  const trunkless = digits.length === 11 && digits.startsWith("0") ? digits.slice(1) : digits;
  return trunkless.length === 10 ? `91${trunkless}` : trunkless;
}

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

/**
 * With no number saved this points at the contact page rather than at a
 * wa.me chat with nobody. There used to be a hard-coded fallback here, a
 * Delhi mobile invented along with the rest of the placeholder shop -- so an
 * unconfigured site sent its customers' enquiries to a stranger.
 */
function waLink(text: string, number?: string | null): string {
  const to = waNumber(number);
  if (!to) return "/contact";
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
}
